// mp3keydump.asi - writes the Max Payne 3 save key of the signed-in account to a text file.
//
// Every save is encrypted with a 50-byte profile key:
//
//     [ 32-byte SpecialKey ][ "PCgh64rwA" ][ Version1 ][ Version2 ][ zero padding ]
//
// The SpecialKey is issued per account by Rockstar's servers and exists only in the game's
// memory, but the game hands the whole profile key to its save-decrypt function every time it
// reads a save. This plugin hooks that function:
//
//   1. the function's first instruction is replaced by a jump to DecryptSaveHook;
//   2. DecryptSaveHook copies the SpecialKey out of the key argument and writes it to
//      mp3_secret_key.txt, next to MaxPayne3.exe (once per run);
//   3. it then calls the trampoline - a copy of the replaced instruction followed by a jump
//      back into the game's function - so the game decrypts the save as it always does.

#define WIN32_LEAN_AND_MEAN
#include <windows.h>

#include <atomic>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <string>

static_assert(sizeof(void*) == 4, "mp3keydump is a 32-bit plugin: build it for x86");

namespace {

// ---- What the plugin knows about MaxPayne3.exe ---------------------------------------------
// Taken from the disassembly of the current Steam release, the only build it was checked on.

// The key argument of the save-decrypt function.
struct ProfileKey
{
    const std::uint8_t* bytes;
    std::uint32_t       size;
};

// The save-decrypt function itself: plain cdecl, four stack arguments, returns bool.
using DecryptSaveFn = bool (__cdecl*)(void* block, std::uint32_t blockSize,
                                      const ProfileKey* key, void* header);

// Where it is, as an offset from the start of the executable in memory.
const std::uintptr_t kDecryptSaveRva = 0x9E4C10;

// Its first instruction, `sub esp, 0x734`. The hook is only installed where these exact bytes
// are found, so any other build of the game is left untouched.
const std::uint8_t kDecryptSavePrologue[] = { 0x81, 0xEC, 0x34, 0x07, 0x00, 0x00 };
const std::size_t  kPrologueSize          = sizeof(kDecryptSavePrologue);

// Layout of a profile key: the SpecialKey, then this marker.
const std::size_t kSpecialKeySize       = 32;
const char        kProfileKeyMarker[]   = "PCgh64rwA";
const std::size_t kProfileKeyMarkerSize = sizeof(kProfileKeyMarker) - 1;

// ---- Output --------------------------------------------------------------------------------

const wchar_t kKeyFileName[] = L"mp3_secret_key.txt";
const wchar_t kLogFileName[] = L"mp3keydump.log";

// Creates or replaces a text file in the folder that holds the game's executable.
bool WriteFileNextToGame(const wchar_t* fileName, const std::string& text)
{
    wchar_t exePath[MAX_PATH];
    const DWORD exePathLength = GetModuleFileNameW(nullptr, exePath, MAX_PATH);
    if (exePathLength == 0 || exePathLength == MAX_PATH)
        return false;

    std::wstring path(exePath, exePathLength);
    path.erase(path.find_last_of(L'\\') + 1);   // keep the folder, drop the executable's name
    path += fileName;

    const HANDLE file = CreateFileW(path.c_str(), GENERIC_WRITE, FILE_SHARE_READ, nullptr,
                                    CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, nullptr);
    if (file == INVALID_HANDLE_VALUE)
        return false;

    DWORD bytesWritten = 0;
    const bool written =
        WriteFile(file, text.data(), static_cast<DWORD>(text.size()), &bytesWritten, nullptr)
        && bytesWritten == text.size();
    CloseHandle(file);
    return written;
}

std::string ToHex(const std::uint8_t* bytes, std::size_t size)
{
    static const char kDigits[] = "0123456789abcdef";

    std::string hex;
    hex.reserve(size * 2);
    for (std::size_t i = 0; i < size; ++i) {
        hex += kDigits[bytes[i] >> 4];
        hex += kDigits[bytes[i] & 0x0F];
    }
    return hex;
}

bool WriteKeyFile(const std::uint8_t* specialKey)
{
    const std::string text =
        "# extracted by mp3keydump.asi (decrypt hook)\r\n"
        "# init string: " + std::string(kProfileKeyMarker) + "\r\n"
        "account = " + ToHex(specialKey, kSpecialKeySize) + "\r\n";
    return WriteFileNextToGame(kKeyFileName, text);
}

// ---- The hook ------------------------------------------------------------------------------

DecryptSaveFn     g_originalDecryptSave = nullptr;   // the trampoline: runs the game's function
std::atomic<bool> g_keyWritten{ false };

// A profile key is recognised by the marker that follows the SpecialKey.
bool IsProfileKey(const ProfileKey* key)
{
    if (key == nullptr || key->bytes == nullptr)
        return false;
    if (key->size < kSpecialKeySize + kProfileKeyMarkerSize)
        return false;

    const std::uint8_t* const marker = key->bytes + kSpecialKeySize;
    return std::memcmp(marker, kProfileKeyMarker, kProfileKeyMarkerSize) == 0;
}

// Called by the game in place of its decrypt function.
bool __cdecl DecryptSaveHook(void* block, std::uint32_t blockSize,
                             const ProfileKey* key, void* header)
{
    if (!g_keyWritten && IsProfileKey(key) && WriteKeyFile(key->bytes)) {
        g_keyWritten = true;
        MessageBeep(MB_OK);   // Windows' "Default Beep", if the user's sound scheme has one
    }
    return g_originalDecryptSave(block, blockSize, key, header);
}

// ---- Installing the hook -------------------------------------------------------------------

const std::uint8_t kJumpOpcode = 0xE9;   // jmp rel32
const std::uint8_t kNopOpcode  = 0x90;
const std::size_t  kJumpSize   = 5;

// Writes `jmp target` at `at`.
void WriteJump(std::uint8_t* at, const void* target)
{
    // The jump distance is counted from the end of the jump instruction.
    const std::uintptr_t jumpEnd = reinterpret_cast<std::uintptr_t>(at) + kJumpSize;
    const std::uint32_t displacement = reinterpret_cast<std::uintptr_t>(target) - jumpEnd;

    at[0] = kJumpOpcode;
    std::memcpy(at + 1, &displacement, sizeof(displacement));
}

// Returns the game's decrypt function, or null if this is not the build the plugin knows.
std::uint8_t* FindDecryptSave()
{
    const auto executable = reinterpret_cast<std::uint8_t*>(GetModuleHandleW(nullptr));
    std::uint8_t* const function = executable + kDecryptSaveRva;

    // The address has to belong to the executable and be readable before it can be compared.
    MEMORY_BASIC_INFORMATION memory;
    const bool readable = VirtualQuery(function, &memory, sizeof(memory)) != 0
                       && memory.AllocationBase == executable
                       && memory.State == MEM_COMMIT
                       && (memory.Protect & (PAGE_NOACCESS | PAGE_GUARD)) == 0;

    const bool known = readable
                    && std::memcmp(function, kDecryptSavePrologue, kPrologueSize) == 0;
    return known ? function : nullptr;
}

// Builds the trampoline: the instruction that the hook's jump is about to overwrite, followed
// by a jump to the instruction after it. Calling it runs the game's function unhooked.
DecryptSaveFn MakeTrampoline(const std::uint8_t* function)
{
    const auto trampoline = static_cast<std::uint8_t*>(VirtualAlloc(
        nullptr, kPrologueSize + kJumpSize, MEM_COMMIT | MEM_RESERVE, PAGE_EXECUTE_READWRITE));
    if (trampoline == nullptr)
        return nullptr;

    std::memcpy(trampoline, function, kPrologueSize);
    WriteJump(trampoline + kPrologueSize, function + kPrologueSize);
    return reinterpret_cast<DecryptSaveFn>(trampoline);
}

// Makes the game call DecryptSaveHook instead of its decrypt function. Returns false, leaving
// the game untouched, if the function is not where the plugin expects it.
//
// This runs while the ASI loader is loading plugins, before the game reads any save, so no
// thread can be inside the function while its first instruction is being replaced.
bool InstallHook()
{
    std::uint8_t* const function = FindDecryptSave();
    if (function == nullptr)
        return false;

    DWORD protection = 0;
    if (!VirtualProtect(function, kPrologueSize, PAGE_EXECUTE_READWRITE, &protection))
        return false;

    g_originalDecryptSave = MakeTrampoline(function);
    const bool hooked = g_originalDecryptSave != nullptr;
    if (hooked) {
        WriteJump(function, reinterpret_cast<const void*>(&DecryptSaveHook));
        std::memset(function + kJumpSize, kNopOpcode, kPrologueSize - kJumpSize);
    }

    VirtualProtect(function, kPrologueSize, protection, &protection);
    FlushInstructionCache(GetCurrentProcess(), function, kPrologueSize);
    return hooked;
}

} // namespace

BOOL WINAPI DllMain(HINSTANCE, DWORD reason, LPVOID)
{
    if (reason == DLL_PROCESS_ATTACH && !InstallHook()) {
        WriteFileNextToGame(kLogFileName,
            "mp3keydump.asi could not find the game's save-decrypt function, so no key will be "
            "dumped. This build of Max Payne 3 is not supported.\r\n");
    }
    return TRUE;
}
