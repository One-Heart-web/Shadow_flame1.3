"use client";

import { useEffect, useState } from "react";

type Participant = { id: string; username: string; created_at: string };
type RankedWinner = { username: string; wins: number };

export default function Home() {
  const [username, setUsername] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [ranking, setRanking] = useState<RankedWinner[]>([]);
  const [limit, setLimit] = useState(100);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [backgroundUrl, setBackgroundUrl] = useState("");

  async function refresh() {
    const response = await fetch("/api/participants", { cache: "no-store" });
    const data = await response.json();
    if (response.ok) { setParticipants(data.participants); setLimit(data.limit); }
  }

  async function refreshRanking() {
    const response = await fetch("/api/ranking", { cache: "no-store" });
    const data = await response.json();
    if (response.ok) setRanking(data.ranking || []);
  }

  useEffect(() => {
    refresh();
    refreshRanking();
    fetch("/api/background", { cache: "no-store" }).then(r => r.json()).then(d => {
      if (d.backgroundUrl) setBackgroundUrl(d.backgroundUrl);
    }).catch(() => {});
    const timer = setInterval(refreshRanking, 30000);
    return () => clearInterval(timer);
  }, []);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/participants", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username })
      });
      const data = await response.json();
      setMessage(data.message || data.error || "Готово");
      if (response.ok) { setUsername(""); await refresh(); }
    } catch { setMessage("Не удалось связаться с сервером"); }
    finally { setBusy(false); }
  }

  return <main className="shell" style={backgroundUrl ? { backgroundImage: `linear-gradient(rgba(9,9,13,.72), rgba(9,9,13,.88)), url("${backgroundUrl}")`, backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" } : undefined}>
    <header className="top"><a className="brand" href="/">SHADOW <span>FLAME</span></a><a className="adminLink" href="/admin">Администратор ↗</a></header>
    <section className="hero">
      <div className="eyebrow">COMMUNITY GIVEAWAY</div>
      <h1>ТВОЙ ШАНС.<br/><span>ТВОЯ ПОБЕДА.</span></h1>
      <p className="lead">Присоединяйся к розыгрышу Shadow Flame. Укажи свой ник и следи за списком участников.</p>
      <form className="joinForm" onSubmit={join}>
        <input value={username} onChange={e => setUsername(e.target.value)} placeholder="Твой ник" maxLength={24} required />
        <button disabled={busy}>{busy ? "Добавляем..." : "Участвовать"}</button>
      </form>
      {message && <p className="message" role="status">{message}</p>}
      <div className="stats"><div><strong>{participants.length}</strong><span>УЧАСТНИКОВ</span></div><div><strong>{limit}</strong><span>ЛИМИТ</span></div><div><strong>{Math.max(0, limit - participants.length)}</strong><span>СВОБОДНЫХ МЕСТ</span></div></div>
    </section>
    <section className="listSection"><div className="sectionHead"><div><div className="eyebrow">THE COMMUNITY</div><h2>УЧАСТНИКИ</h2></div><span className="count">{participants.length} / {limit}</span></div>
      {participants.length ? <div className="participants">{participants.map((p, i) => <div className="participant" key={p.id}><span className="number">{String(i + 1).padStart(2, "0")}</span><span>{p.username}</span><span className="dot"/></div>)}</div> : <div className="empty">Пока нет участников. Стань первым!</div>}
    </section>
    <section className="listSection"><div className="sectionHead"><div><div className="eyebrow">HALL OF FAME</div><h2>РЕЙТИНГ ПОБЕДИТЕЛЕЙ</h2></div><span className="count">ТОП {ranking.length}</span></div>
      {ranking.length ? <div className="rankingList">{ranking.map((winner, i) => <div className="rankingItem" key={winner.username.toLowerCase()}><span className="rankingPlace">{String(i + 1).padStart(2, "0")}</span><strong>{winner.username}</strong><span className="winCount">{winner.wins} {winner.wins === 1 ? "ПОБЕДА" : winner.wins >= 2 && winner.wins <= 4 ? "ПОБЕДЫ" : "ПОБЕД"}</span></div>)}</div> : <div className="empty">Побед пока нет. Здесь появится рейтинг после первого розыгрыша!</div>}
    </section>
    <footer>© {new Date().getFullYear()} SHADOW FLAME <span>PLAY FAIR. WIN BIG.</span></footer>
  </main>;
}
