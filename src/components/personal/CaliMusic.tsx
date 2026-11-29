"use client";

import { useState } from "react";
import { ExternalLink, Music, Search, Trash2 } from "lucide-react";
import { SEARCH_URL, appUrl, parseYouTube, type Track } from "./music";

type Props = { track: Track | null; onSave: (t: Track | null) => boolean };

export function CaliMusic({ track, onSave }: Props) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseYouTube(text);
    if (!parsed) {
      setError("Cole um link do YouTube Music ou do YouTube (playlist ou música).");
      return;
    }
    if (!onSave(parsed)) {
      setError("Não consegui salvar neste navegador.");
      return;
    }
    setText("");
    setError(null);
  }

  return (
    <section className="cz-music">
      <h2 className="pz-poster pz-h2">
        <Music size={22} aria-hidden="true" /> Trilha sonora <small>toca durante o treino</small>
      </h2>
      {track ? (
        <div className="cz-music-set">
          <div className="cz-music-actions">
            <p className="cz-music-ok">
              <Music size={15} aria-hidden="true" /> {track.kind === "list" ? "Playlist salva" : "Música salva"}
            </p>
            <p className="pz-fine">Na missão, toque em ♫ no topo e dê play: a música toca junto com o timer. Ou abra no app antes de começar.</p>
            <a className="pz-btn" href={appUrl(track)} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={14} aria-hidden="true" /> Abrir no YouTube Music
            </a>
            <button type="button" className="pz-link" onClick={() => onSave(null)}>
              <Trash2 size={13} aria-hidden="true" /> Trocar playlist
            </button>
          </div>
        </div>
      ) : (
        <form className="cz-music-form" onSubmit={submit}>
          <p className="pz-fine">No YouTube Music, abra a playlist, toque em Compartilhar → Copiar link e cole aqui. Fica salvo só neste aparelho.</p>
          <div className="cz-music-row">
            <input className="pz-input" type="url" inputMode="url" placeholder="https://music.youtube.com/playlist?list=…" aria-label="Link da playlist" value={text} onChange={(e) => setText(e.target.value)} />
            <button type="submit" className="pz-btn pz-btn-hot">
              Salvar
            </button>
          </div>
          <a className="pz-link" href={SEARCH_URL} target="_blank" rel="noopener noreferrer">
            <Search size={13} aria-hidden="true" /> Procurar playlists de treino no YouTube Music
          </a>
          {error && (
            <p className="pz-err" role="alert">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
