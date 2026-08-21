// hook the save-decrypt function. Whenever the
// game loads or writes a save it calls this function with the profile key as an
// argument, so the hook captures the exact key.
//
//   decrypt(secblock, len, ctx, header)   [cdecl]   at RVA 0x9E4C10 (imagebase 0x400000)
//   ctx = { keyptr, keylen, flag }   ; key = [32-byte SpecialKey]["PCgh64rwA"+V1+V2 + 00...]

#include <windows.h>
#include <stdio.h>
#include <vector>
#include <string>

static const char* INIT_STRING = "PCgh64rwA";
static const DWORD DECRYPT_RVA = 0x9E4C10;      // save-decrypt fn (imagebase 0x400000)

// ---- capture globals (written by the hook stub) ----
static volatile unsigned char g_key[64];
static volatile long g_keylen = 0;
static volatile long g_have = 0;
static void* g_resume = 0;                       // = target + 6 (after stolen prologue)

// ---- output helpers ----------------------------------------------------------
static void out_path(wchar_t* path, const wchar_t* name) {
    GetModuleFileNameW(NULL, path, MAX_PATH);
    wchar_t* slash = wcsrchr(path, L'\\');
    if (slash) *(slash + 1) = 0;
    wcscat_s(path, MAX_PATH, name);
}

static void hex32(const unsigned char* key, char* hex) {
    for (int i = 0; i < 32; i++) sprintf_s(hex + i * 2, 3, "%02x", key[i]);
}

static void write_result(const unsigned char* key, const char* init, const char* how) {
    wchar_t path[MAX_PATH];
    out_path(path, L"mp3_secret_key.txt");
    char hex[65]; hex32(key, hex);
    char body[256];
    int n = sprintf_s(body, sizeof(body),
        "# extracted by mp3keydump.asi (%s)\r\n"
        "# init string: %s\r\n"
        "account = %s\r\n", how, init, hex);
    HANDLE f = CreateFileW(path, GENERIC_WRITE, FILE_SHARE_READ, NULL,
                           CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL);
    if (f != INVALID_HANDLE_VALUE) {
        DWORD w; WriteFile(f, body, n, &w, NULL);
        CloseHandle(f);
    }
    MessageBeep(MB_OK);
}

// the hook stub: reads ctx->key at decrypt() entry, then runs the stolen
// prologue and jumps back. naked = we control the whole frame. 
__declspec(naked) static void hook_stub() {
    __asm {
        pushad
        pushfd
        mov  esi, dword ptr [esp + 0x30]     // a3 = ctx  (pushad 0x20 + pushfd 4 + [esp+0x0C])
        test esi, esi
        jz   done
        mov  edi, dword ptr [esi]            // keyptr
        mov  ecx, dword ptr [esi + 4]        // keylen
        test ecx, ecx
        jz   done
        cmp  ecx, 64
        jbe  len_ok
        mov  ecx, 64
    len_ok:
        lea  ebx, g_key
        xor  edx, edx
    cpy:
        cmp  edx, ecx
        jae  cpy_done
        mov  al, byte ptr [edi + edx]
        mov  byte ptr [ebx + edx], al
        inc  edx
        jmp  cpy
    cpy_done:
        mov  dword ptr g_keylen, ecx
        mov  dword ptr g_have, 1
    done:
        popfd
        popad
        sub  esp, 0x734                      // stolen original prologue (sub esp, 0x734)
        jmp  dword ptr g_resume
    }
}

static bool install_hook() {
    BYTE* base = (BYTE*)GetModuleHandleW(NULL);
    if (!base) return false;
    BYTE* target = base + DECRYPT_RVA;
    // sanity: the function starts with  81 EC 34 07 00 00  (sub esp, 0x734)
    if (!(target[0] == 0x81 && target[1] == 0xEC &&
          target[2] == 0x34 && target[3] == 0x07)) {
        return false;
    }
    g_resume = target + 6;
    DWORD old;
    if (!VirtualProtect(target, 6, PAGE_EXECUTE_READWRITE, &old)) return false;
    target[0] = 0xE9;                                    // jmp rel32
    *(DWORD*)(target + 1) = (DWORD)((BYTE*)hook_stub - (target + 5));
    target[5] = 0x90;                                    // nop (pad the 6th byte)
    VirtualProtect(target, 6, old, &old);
    FlushInstructionCache(GetCurrentProcess(), target, 6);
    return true;
}

// ---- backup: marker-anchored memory scan (unambiguous when the temp buffer exists)
static bool readable(DWORD p) {
    if (p & PAGE_GUARD) return false;
    DWORD m = p & 0xFF;
    return m == PAGE_READONLY || m == PAGE_READWRITE || m == PAGE_WRITECOPY ||
           m == PAGE_EXECUTE_READ || m == PAGE_EXECUTE_READWRITE || m == PAGE_EXECUTE_WRITECOPY;
}
static bool entropy_ok(const unsigned char* p) {
    bool seen[256] = { false }; int distinct = 0, nonprint = 0, zeros = 0;
    for (int i = 0; i < 32; i++) {
        if (!seen[p[i]]) { seen[p[i]] = true; distinct++; }
        if (p[i] < 0x20 || p[i] >= 0x7f) nonprint++;
        if (p[i] == 0) zeros++;
    }
    return distinct >= 20 && nonprint >= 8 && zeros <= 6;
}
static bool safe_copy(unsigned char* dst, const void* src, size_t n) {
    __try { memcpy(dst, src, n); return true; }
    __except (EXCEPTION_EXECUTE_HANDLER) { return false; }
}
static bool scan_marker(const unsigned char* d, size_t len, unsigned char* out) {
    size_t ilen = strlen(INIT_STRING);
    for (size_t i = 32; i + ilen + 2 < len; i++) {
        if (d[i] != (unsigned char)INIT_STRING[0]) continue;
        if (memcmp(d + i, INIT_STRING, ilen) != 0) continue;
        const unsigned char* pre = d + i - 32;
        if (!entropy_ok(pre)) continue;
        size_t j = i + ilen, digits = 0;
        while (j < len && d[j] >= '0' && d[j] <= '9') { j++; digits++; }
        if (digits >= 1 && digits <= 6 && j < len && d[j] == 0) {
            memcpy(out, pre, 32);
            return true;
        }
    }
    return false;
}

static DWORD WINAPI worker(LPVOID) {
    // install the hook (retry briefly in case the image is not ready yet)
    bool hooked = false;
    for (int i = 0; i < 50 && !hooked; i++) { hooked = install_hook(); if (!hooked) Sleep(200); }

    std::vector<unsigned char> buf;
    unsigned char mk[32];
    SYSTEM_INFO si; GetSystemInfo(&si);

    for (int round = 0; round < 100000; round++) {   // effectively the whole session
        // hook captured the key?
        if (g_have) {
            unsigned char key[32];
            for (int i = 0; i < 32; i++) key[i] = g_key[i];
            // detect the init string from the captured buffer (bytes 32..) if present
            char init[16] = "PCgh64rwA";
            write_result(key, init, "decrypt hook");
            return 0;
        }
        // backup: marker scan (cheap, only fires if the temp buffer is present)
        unsigned char* addr = (unsigned char*)si.lpMinimumApplicationAddress;
        unsigned char* end  = (unsigned char*)si.lpMaximumApplicationAddress;
        while (addr < end) {
            MEMORY_BASIC_INFORMATION mbi;
            if (!VirtualQuery(addr, &mbi, sizeof(mbi))) break;
            unsigned char* next = (unsigned char*)mbi.BaseAddress + mbi.RegionSize;
            if (mbi.State == MEM_COMMIT && mbi.Type == MEM_PRIVATE && readable(mbi.Protect)
                && mbi.RegionSize <= (64u << 20)) {
                size_t sz = (size_t)mbi.RegionSize;
                if (buf.size() < sz) buf.resize(sz);
                if (safe_copy(buf.data(), mbi.BaseAddress, sz) && scan_marker(buf.data(), sz, mk)) {
                    write_result(mk, INIT_STRING, "temp key buffer");
                    return 0;
                }
            }
            addr = next;
        }
        Sleep(300);
    }
    return 0;
}

BOOL WINAPI DllMain(HINSTANCE h, DWORD reason, LPVOID) {
    if (reason == DLL_PROCESS_ATTACH) {
        DisableThreadLibraryCalls(h);
        CreateThread(NULL, 0, worker, NULL, 0, NULL);
    }
    return TRUE;
}
