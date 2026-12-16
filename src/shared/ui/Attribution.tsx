export function Attribution({ credits = false }: { credits?: boolean } = {}) {
  return (
    <div className="flex flex-wrap items-center gap-4 py-5 text-xs leading-relaxed">
      <img src="/tmdb.svg" width="100" height="13" alt="TMDB" />
      <p>
        {credits
          ? 'This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.'
          : 'This product uses the TMDB API but is not endorsed or certified by TMDB.'}
      </p>
    </div>
  )
}
