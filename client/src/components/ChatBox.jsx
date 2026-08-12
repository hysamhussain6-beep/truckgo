import { useEffect, useRef, useState } from 'react';
import api from '../api';
import { getSocket } from '../socket';
import { useAuth } from '../context/AuthContext';

export default function ChatBox({ bookingId, disabled }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    api.get(`/bookings/${bookingId}/messages`).then((res) => {
      if (mounted) setMessages(res.data);
    });

    const socket = getSocket();
    socket.emit('join_booking', bookingId);

    function onNewMessage(msg) {
      if (msg.booking_id === bookingId || String(msg.booking_id) === String(bookingId)) {
        setMessages((prev) => [...prev, msg]);
      }
    }
    socket.on('new_message', onNewMessage);
    return () => {
      mounted = false;
      socket.off('new_message', onNewMessage);
    };
  }, [bookingId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    const socket = getSocket();
    socket.emit('send_message', { bookingId, text });
    setText('');
  }

  return (
    <div className="flex h-80 flex-col rounded-xl border border-ink-200 bg-white">
      <div className="border-b border-ink-100 px-4 py-2 text-sm font-semibold text-ink-700">Chat</div>
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <p className="text-center text-sm text-ink-400">No messages yet — say hello 👋</p>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === user.id;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[75%] rounded-2xl px-3 py-1.5 text-sm ${
                  mine ? 'bg-ink-950 text-white' : 'bg-ink-100 text-ink-800'
                }`}
              >
                {!mine && <div className="text-[10px] font-semibold uppercase text-ink-400">{m.sender_name}</div>}
                {m.text}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-ink-100 p-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled}
          placeholder={disabled ? 'Chat is closed for this booking' : 'Type a message…'}
          className="flex-1 rounded-full border border-ink-200 px-4 py-2 text-sm focus:border-brand-500 focus:outline-none disabled:bg-ink-50"
        />
        <button
          disabled={disabled}
          className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}
