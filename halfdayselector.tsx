import type { Dayjs } from "dayjs";

interface HalfDaySelectorProps {
  visible: boolean;
  selectedDate: Dayjs | null;
  firstHalf: boolean;
  secondHalf: boolean;
  error?: string;

  onFirstHalfChange: (checked: boolean) => void;
  onSecondHalfChange: (checked: boolean) => void;
}

const HalfDaySelector = ({
  visible,
  selectedDate,
  firstHalf,
  secondHalf,
  error,
  onFirstHalfChange,
  onSecondHalfChange,
}: HalfDaySelectorProps) => {
  if (!visible) return null;

  return (
    <section className="half-day-panel" aria-label="Half day selection">
      <div className="half-day-table" role="group" aria-label="Leave day schedule">
        <div className="half-day-table-header">
          <span>Date</span>
          <span>First Half</span>
          <span>Second Half</span>
          <span>Day Type</span>
        </div>
        <div className="half-day-table-row">
          <time dateTime={selectedDate?.format("YYYY-MM-DD")}>{selectedDate?.format("DD/MMM/YYYY")}</time>
          <label className="half-day-toggle">
            <span className="sr-only">First Half</span>
          <input
            type="checkbox"
            checked={firstHalf}
            onChange={(event) => onFirstHalfChange(event.target.checked)}
            />
          </label>
          <label className="half-day-toggle">
            <span className="sr-only">Second Half</span>
          <input
            type="checkbox"
            checked={secondHalf}
            onChange={(event) => onSecondHalfChange(event.target.checked)}
            />
          </label>
          <span className="day-type">Working</span>
        </div>
      </div>

      {!firstHalf && !secondHalf && (
        <div className="status warning" style={{ marginTop: "12px" }}>
          Please select at least one half.
        </div>
      )}

      {error && (
        <div className="status error" style={{ marginTop: "12px" }}>
          {error}
        </div>
      )}
    </section>
  );
};

export default HalfDaySelector;
