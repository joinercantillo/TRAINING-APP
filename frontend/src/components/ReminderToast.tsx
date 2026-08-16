import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BellRing, X } from 'lucide-react';
import { dueReminder, loadReminders, type ReminderItem } from '../lib/reminders';

export function ReminderToast() {
  const [item, setItem] = useState<ReminderItem | null>(null);

  useEffect(() => {
    const check = () => setItem(dueReminder(loadReminders(), new Date()) ?? null);
    check();
    const t = setInterval(check, 15_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!item) return;
    const t = setTimeout(() => setItem(null), 12_000);
    return () => clearTimeout(t);
  }, [item]);

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          className="pb-safe fixed inset-x-4 bottom-4 z-[60] mx-auto max-w-sm"
        >
          <div className="flex items-start gap-3 rounded-2xl border border-brand-500/30 bg-slate-900 p-4 shadow-2xl shadow-black/40">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/20 text-xl">
              {item.icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-50">
                <BellRing className="h-3.5 w-3.5 text-brand-400" /> {item.title}
              </p>
              <p className="mt-0.5 text-sm text-slate-300">{item.message}</p>
            </div>
            <button onClick={() => setItem(null)} className="rounded-lg p-1.5 text-slate-500 transition-colors hover:text-slate-300">
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
