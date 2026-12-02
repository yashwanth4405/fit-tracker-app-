import { useState, type FormEvent } from 'react';
import { Send, Sparkles, Loader2 } from 'lucide-react';

export default function AICoach() {
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const sendMessage = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!message.trim() || loading) return;

    setLoading(true);
    setError('');
    setReply('');

    try {
      const response = await fetch('http://localhost:3001/api/coach', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Something went wrong.');
      }

      setReply(data.reply);
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to the AI coach.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl border border-purple-500/20 bg-zinc-900 p-6">
      <div className="mb-5 flex items-center gap-3">
        <Sparkles className="text-purple-400" size={25} />
        <h2 className="text-xl font-bold text-white">
         HabitPilot  AI Coach
        </h2>
      </div>

      <form onSubmit={sendMessage}>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ask your AI habit coach something..."
          maxLength={2000}
          rows={3}
          className="w-full rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-white outline-none focus:border-purple-500"
        />

        <button
          type="submit"
          disabled={loading || !message.trim()}
          className="mt-3 flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={18} />
              Thinking...
            </>
          ) : (
            <>
              <Send size={18} />
              Ask AI Coach
            </>
          )}
        </button>
      </form>

      {error && (
        <p className="mt-4 text-sm text-red-400">{error}</p>
      )}

      {reply && (
        <div className="mt-5 whitespace-pre-wrap rounded-xl bg-zinc-950 p-4 text-sm leading-7 text-zinc-200">
          {reply}
        </div>
      )}
    </section>
  );
}