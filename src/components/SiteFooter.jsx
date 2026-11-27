import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { siGithub } from 'simple-icons';

const REPOSITORY = 'stormofpayne/mp3-savegame-tool';
const REPOSITORY_URL = `https://github.com/${REPOSITORY}`;

export default function SiteFooter() {
  const stars = useStarCount(REPOSITORY);

  return (
    <footer className="footer">
      <div>created by <b>StormOfPayne</b></div>
      <div className="footer__links">
        <a className="footer__link" href={REPOSITORY_URL} target="_blank" rel="noreferrer">
          <GitHubMark /> GitHub
        </a>
        <a className="footer__link" href={REPOSITORY_URL} target="_blank" rel="noreferrer">
          <Star size={14} aria-hidden="true" /> Star
          {stars !== null && <span className="footer__count">{stars}</span>}
        </a>
      </div>
    </footer>
  );
}

// GitHub's mark, from Simple Icons (lucide no longer ships brand icons).
function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
      <path d={siGithub.path} />
    </svg>
  );
}

// The repository's star count, or null until GitHub answers (and if it never does).
function useStarCount(repository) {
  const [stars, setStars] = useState(null);

  useEffect(() => {
    let current = true;
    fetch(`https://api.github.com/repos/${repository}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (current && Number.isInteger(data?.stargazers_count)) setStars(data.stargazers_count);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [repository]);

  return stars;
}
