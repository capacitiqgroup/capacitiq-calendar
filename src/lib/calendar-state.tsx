import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type CalendarState = {
  year: number;
  month: number;
  selectedDate: Date;
  setMonth: (year: number, month: number) => void;
  setSelectedDate: (date: Date) => void;
  today: () => void;
};

const CalendarStateContext = createContext<CalendarState | null>(null);

function normalizeMonth(year: number, month: number) {
  const date = new Date(year, month, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function CalendarStateProvider({ children }: { children: ReactNode }) {
  const now = new Date();
  const [visibleMonth, setVisibleMonth] = useState(() => ({
    year: now.getFullYear(),
    month: now.getMonth(),
  }));
  const [selectedDate, setSelectedDateState] = useState(
    () => new Date(now.getFullYear(), now.getMonth(), now.getDate()),
  );

  const value = useMemo<CalendarState>(() => ({
    year: visibleMonth.year,
    month: visibleMonth.month,
    selectedDate,
    setMonth: (year, month) => {
      const next = normalizeMonth(year, month);
      setVisibleMonth(next);
      setSelectedDateState((current) => {
        const daysInNextMonth = new Date(next.year, next.month + 1, 0).getDate();
        const day = Math.min(current.getDate(), daysInNextMonth);
        return new Date(next.year, next.month, day);
      });
    },
    setSelectedDate: (date) => {
      const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      setSelectedDateState(next);
      setVisibleMonth({ year: next.getFullYear(), month: next.getMonth() });
    },
    today: () => {
      const next = new Date();
      const today = new Date(next.getFullYear(), next.getMonth(), next.getDate());
      setSelectedDateState(today);
      setVisibleMonth({ year: today.getFullYear(), month: today.getMonth() });
    },
  }), [selectedDate, visibleMonth]);

  return <CalendarStateContext.Provider value={value}>{children}</CalendarStateContext.Provider>;
}

export function useCalendarState() {
  const context = useContext(CalendarStateContext);
  if (!context) {
    throw new Error("useCalendarState must be used inside CalendarStateProvider");
  }
  return context;
}