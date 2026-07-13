import { useEffect, useRef, useState, type ReactNode } from "react";
import dayjs from "dayjs";
import type { Dayjs } from "dayjs";
import type { LeaveType } from "../../types/leave";

interface LeaveFormProps {
  leaveType: LeaveType | "";
  leaveTypes: LeaveType[];

  fromDate: Dayjs | null;
  toDate: Dayjs | null;
  minDate: Dayjs;
  maxDate: Dayjs;
  dateDuration: number;

  reason: string;

  errors: Record<string, string>;

  halfDaySelection?: ReactNode;
  uploadSlot?: ReactNode;

  onLeaveTypeChange: (value: LeaveType) => void;
  onFromDateChange: (value: Dayjs | null) => void;
  onToDateChange: (value: Dayjs | null) => void;
  onReasonChange: (value: string) => void;
}

interface DateFieldProps {
  id: string;
  value: Dayjs | null;
  minDate: Dayjs;
  maxDate: Dayjs;
  onChange: (value: Dayjs | null) => void;
  isCalendarOpen: boolean;
  onCalendarOpenChange: (isOpen: boolean) => void;
}

const formatDateInput = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
};

interface LeaveTypeSelectProps {
  value: LeaveType | "";
  options: LeaveType[];
  onChange: (value: LeaveType) => void;
}

const LeaveTypeSelect = ({ value, options, onChange }: LeaveTypeSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => Math.max(0, options.indexOf(value as LeaveType)));
  const selectRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!isOpen) return;

    const closeWhenClickingOutside = (event: PointerEvent) => {
      if (!selectRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("pointerdown", closeWhenClickingOutside);
    document.addEventListener("keydown", closeOnEscape);
    optionRefs.current[activeIndex]?.focus();
    return () => {
      document.removeEventListener("pointerdown", closeWhenClickingOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [activeIndex, isOpen]);

  const selectOption = (option: LeaveType) => {
    onChange(option);
    setActiveIndex(options.indexOf(option));
    setIsOpen(false);
  };

  const moveActiveOption = (nextIndex: number) => {
    const boundedIndex = (nextIndex + options.length) % options.length;
    setActiveIndex(boundedIndex);
    optionRefs.current[boundedIndex]?.focus();
  };

  return (
    <div ref={selectRef} className={`liquid-select${isOpen ? " is-open" : ""}`}>
      <button
        id="leave-type"
        type="button"
        className="liquid-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls="leave-type-options"
        onClick={() => {
          setActiveIndex(Math.max(0, options.indexOf(value as LeaveType)));
          setIsOpen((open) => !open);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex(Math.max(0, options.indexOf(value as LeaveType)));
          }
        }}
      >
        <span>{value || "Select leave type"}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 9 5 5 5-5" /></svg>
      </button>
      {isOpen && (
        <div id="leave-type-options" className="liquid-select-menu" role="listbox" aria-labelledby="leave-type">
          {options.map((option, index) => (
            <button
              key={option}
              ref={(element) => { optionRefs.current[index] = element; }}
              type="button"
              role="option"
              aria-selected={value === option}
              className={`liquid-select-option${value === option ? " is-selected" : ""}`}
              onClick={() => selectOption(option)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") { event.preventDefault(); moveActiveOption(index + 1); }
                if (event.key === "ArrowUp") { event.preventDefault(); moveActiveOption(index - 1); }
                if (event.key === "Home") { event.preventDefault(); moveActiveOption(0); }
                if (event.key === "End") { event.preventDefault(); moveActiveOption(options.length - 1); }
                if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectOption(option); }
              }}
            >
              <span>{option}</span>
              {value === option && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const DateField = ({
  id,
  value,
  minDate,
  maxDate,
  onChange,
  isCalendarOpen,
  onCalendarOpenChange,
}: DateFieldProps) => {
  const [inputValue, setInputValue] = useState(value ? value.format("DD-MM-YYYY") : "");
  const [inputError, setInputError] = useState("");
  const [visibleMonth, setVisibleMonth] = useState((value ?? dayjs()).startOf("month"));
  const dateFieldRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isCalendarOpen) return;

    const closeWhenClickingOutside = (event: PointerEvent) => {
      if (!dateFieldRef.current?.contains(event.target as Node)) {
        onCalendarOpenChange(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCalendarOpenChange(false);
    };

    document.addEventListener("pointerdown", closeWhenClickingOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeWhenClickingOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isCalendarOpen, onCalendarOpenChange]);

  const handleChange = (rawValue: string) => {
    const formattedValue = formatDateInput(rawValue);
    setInputValue(formattedValue);
    setInputError("");

    if (/[^\d-]/.test(rawValue)) {
      setInputError("Use numbers in DD-MM-YYYY format.");
      return;
    }

    const digits = formattedValue.replace(/\D/g, "");
    if (!digits) {
      onChange(null);
      return;
    }

    if (digits.length === 8) {
      const [day, month, year] = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)];
      const parsedDate = dayjs(`${year}-${month}-${day}`);
      const isValidDate = parsedDate.isValid() && parsedDate.format("DDMMYYYY") === digits;

      if (!isValidDate) {
        setInputError("Enter a valid calendar date.");
      } else if (parsedDate.isBefore(minDate, "day") || parsedDate.isAfter(maxDate, "day")) {
        setInputError(`Choose a date from ${minDate.format("DD-MM-YYYY")} to ${maxDate.format("DD-MM-YYYY")}.`);
      } else {
        onChange(parsedDate);
      }
    }
  };

  const calendarStart = visibleMonth.startOf("month").startOf("week");
  const calendarDays = Array.from({ length: 42 }, (_, index) => calendarStart.add(index, "day"));
  const selectDate = (date: Dayjs) => {
    if (date.isBefore(minDate, "day") || date.isAfter(maxDate, "day")) return;
    setInputValue(date.format("DD-MM-YYYY"));
    onChange(date);
    onCalendarOpenChange(false);
  };

  return (
    <div ref={dateFieldRef} className="date-input-shell">
      <div className={`date-input-control${inputError ? " has-error" : ""}`}>
        <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd-mm-yyyy"
        value={inputValue}
        maxLength={10}
        aria-describedby={inputError ? `${id}-format ${id}-error` : `${id}-format`}
        aria-invalid={Boolean(inputError)}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={() => {
          if (inputValue && inputValue.replace(/\D/g, "").length !== 8) {
            setInputError("Complete the date as DD-MM-YYYY.");
          }
        }}
      />
        <button
        type="button"
        className="date-picker-button"
        aria-label="Open calendar"
        aria-expanded={isCalendarOpen}
        onClick={() => {
          setVisibleMonth((value ?? dayjs()).startOf("month"));
          onCalendarOpenChange(!isCalendarOpen);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 3v3m10-3v3M4.5 9.5h15M6.5 5h11A1.5 1.5 0 0 1 19 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 17.5v-11A1.5 1.5 0 0 1 6.5 5Z" />
          <path d="M8 13h.01M12 13h.01M16 13h.01M8 16h.01M12 16h.01" />
        </svg>
        </button>
      </div>
      {isCalendarOpen && (
        <div className="liquid-calendar" role="dialog" aria-label="Choose date">
          <div className="calendar-toolbar">
            <button type="button" className="calendar-nav" aria-label="Previous month" onClick={() => setVisibleMonth((month) => month.subtract(1, "month"))}>‹</button>
            <strong>{visibleMonth.format("MMMM YYYY")}</strong>
            <button type="button" className="calendar-nav" aria-label="Next month" onClick={() => setVisibleMonth((month) => month.add(1, "month"))}>›</button>
          </div>
          <div className="calendar-weekdays" aria-hidden="true">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <span key={day}>{day}</span>)}
          </div>
          <div className="calendar-days">
            {calendarDays.map((date) => {
              const isSelected = value?.isSame(date, "day");
              const isToday = dayjs().isSame(date, "day");
              const isOutsideMonth = !date.isSame(visibleMonth, "month");
              const isDisabled = date.isBefore(minDate, "day") || date.isAfter(maxDate, "day");
              const isWeekend = date.day() === 0 || date.day() === 6;
              return (
                <button
                  key={date.format("YYYY-MM-DD")}
                  type="button"
                  className={`calendar-day${isSelected ? " selected" : ""}${isToday ? " today" : ""}${isOutsideMonth ? " outside" : ""}${isWeekend ? " weekend" : ""}`}
                  disabled={isDisabled}
                  aria-label={date.format("D MMMM YYYY")}
                  aria-pressed={isSelected}
                  onClick={() => selectDate(date)}
                >{date.date()}</button>
              );
            })}
          </div>
          <div className="calendar-footer">
            <button type="button" onClick={() => { setInputValue(""); onChange(null); onCalendarOpenChange(false); }}>Clear</button>
            <button type="button" onClick={() => { const today = dayjs(); setVisibleMonth(today.startOf("month")); selectDate(today); }}>Today</button>
          </div>
        </div>
      )}
      {inputError && <p id={`${id}-error`} className="date-input-error" role="alert">{inputError}</p>}
    </div>
  );
};

const LeaveForm = ({
  leaveType,
  leaveTypes,
  fromDate,
  toDate,
  minDate,
  maxDate,
  dateDuration,
  reason,
  errors,
  halfDaySelection,
  uploadSlot,
  onLeaveTypeChange,
  onFromDateChange,
  onToDateChange,
  onReasonChange,
}: LeaveFormProps) => {
  const [openCalendarId, setOpenCalendarId] = useState<string | null>(null);
  const toDateMin = fromDate && fromDate.isAfter(minDate, "day") ? fromDate : minDate;

  return (
    <div className="form-grid">
      <div className="form-row">
        <div className="field-group">
          <label htmlFor="leave-type">Leave Type <span className="required">*</span></label>
          <LeaveTypeSelect value={leaveType} options={leaveTypes} onChange={onLeaveTypeChange} />
          {errors.leaveType && <p className="status error">{errors.leaveType}</p>}
        </div>

        <div className="field-group">
          <label htmlFor="from-date">From Date <span className="required">*</span></label>
          <DateField
            key={fromDate?.valueOf() ?? "from-empty"}
            id="from-date"
            value={fromDate}
            minDate={minDate}
            maxDate={maxDate}
            onChange={onFromDateChange}
            isCalendarOpen={openCalendarId === "from-date"}
            onCalendarOpenChange={(isOpen) => setOpenCalendarId(isOpen ? "from-date" : null)}
          />
          <span id="from-date-format" className="date-format-hint">Type as DDMMYYYY</span>
          {errors.fromDate && <p className="status error">{errors.fromDate}</p>}
        </div>

        <div className="field-group">
          <label htmlFor="to-date">To Date <span className="required">*</span></label>
          <DateField
            key={toDate?.valueOf() ?? "to-empty"}
            id="to-date"
            value={toDate}
            minDate={toDateMin}
            maxDate={maxDate}
            onChange={onToDateChange}
            isCalendarOpen={openCalendarId === "to-date"}
            onCalendarOpenChange={(isOpen) => setOpenCalendarId(isOpen ? "to-date" : null)}
          />
          <span id="to-date-format" className="date-format-hint">Type as DDMMYYYY</span>
          {errors.toDate && <p className="status error">{errors.toDate}</p>}
        </div>

        <div className="metric-card">
          <span className="text-small">Date Duration</span>
          <strong>{dateDuration}<span> Days</span></strong>
        </div>
      </div>

      {halfDaySelection}

      <div className="form-row split-2">
        <div className="field-group panel-card">
          <label htmlFor="reason">Reason for Leave</label>
          <textarea
            id="reason"
            rows={8}
            placeholder="Type the reason for your leave... (optional)"
            value={reason}
            maxLength={500}
            onChange={(event) => onReasonChange(event.target.value)}
          />
          <span className="text-small reason-count">{reason.length}/500</span>
          {errors.reason && <p className="status error">{errors.reason}</p>}
        </div>

        {uploadSlot}
      </div>
    </div>
  );
};

export default LeaveForm;
