import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dayjs, { type Dayjs } from "dayjs";

import type { LeaveType } from "../../types/leave";
import HalfDaySelector from "./halfdayselector";
import LeaveForm from "./leaveform";
import LeaveUploader from "./leaveuploader";

const MAX_DAYS = 30;
const MAX_REASON_LENGTH = 500;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const LEAVE_TYPES: LeaveType[] = [
  "Causal Leave (CL)",
  "Sick Leave (SL)",
  "Restricted Holiday (RH)",
  "Loss of Pay (LOP)",
];

const LEAVE_BALANCE = [
  { type: "CL", balance: 1 },
  { type: "SL", balance: 0.5 },
  { type: "RH", balance: 1 },
];

const ALLOWED_FILE_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
]);

const isWeekend = (date: Dayjs) => date.day() === 0 || date.day() === 6;

const countWorkingDays = (fromDate: Dayjs | null, toDate: Dayjs | null) => {
  if (!fromDate || !toDate) return 0;

  let count = 0;
  let current = fromDate;
  while (current.isBefore(toDate) || current.isSame(toDate, "day")) {
    if (!isWeekend(current)) count++;
    current = current.add(1, "day");
  }

  return count;
};

const LeaveApply = () => {
  const minSelectableDate = useMemo(() => dayjs().subtract(7, "day"), []);
  const maxSelectableDate = useMemo(() => dayjs().add(1, "year"), []);
  const uploadTimerRef = useRef<number | undefined>(undefined);

  const [leaveType, setLeaveType] = useState<LeaveType | "">("");
  const [fromDate, setFromDate] = useState<Dayjs | null>(null);
  const [toDate, setToDate] = useState<Dayjs | null>(null);
  const [reason, setReason] = useState("");
  const [firstHalf, setFirstHalf] = useState(true);
  const [secondHalf, setSecondHalf] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const workingDays = useMemo(() => countWorkingDays(fromDate, toDate), [fromDate, toDate]);
  const leaveDays = useMemo(() => {
    const isSingleWorkingDay = workingDays === 1 && fromDate?.isSame(toDate, "day");
    return isSingleWorkingDay && firstHalf !== secondHalf ? 0.5 : workingDays;
  }, [firstHalf, fromDate, secondHalf, toDate, workingDays]);

  const clearUploadTimer = useCallback(() => {
    if (uploadTimerRef.current === undefined) return;
    window.clearInterval(uploadTimerRef.current);
    uploadTimerRef.current = undefined;
  }, []);

  const clearValidationErrors = useCallback((keys: string[]) => {
    setErrors((current) => {
      if (!keys.some((key) => key in current)) return current;

      const next = { ...current };
      keys.forEach((key) => delete next[key]);
      return next;
    });
  }, []);

  useEffect(() => clearUploadTimer, [clearUploadTimer]);

  const validateForm = () => {
    const validationErrors: Record<string, string> = {};

    if (!leaveType) validationErrors.leaveType = "Please select leave type.";
    if (!fromDate) validationErrors.fromDate = "From Date is required.";
    if (!toDate) validationErrors.toDate = "To Date is required.";
    if (fromDate?.isBefore(minSelectableDate, "day")) {
      validationErrors.fromDate = "Leave can only be applied up to 7 days in the past.";
    }
    if (fromDate && toDate && toDate.isBefore(fromDate)) {
      validationErrors.toDate = "To Date cannot be before From Date.";
    }
    if (workingDays <= 0) validationErrors.toDate = "Selected dates contain no working days.";
    if (workingDays > MAX_DAYS) validationErrors.toDate = "Maximum leave allowed is 30 days.";
    if (workingDays === 1 && !firstHalf && !secondHalf) {
      validationErrors.halfDay = "Select at least one half.";
    }
    if (reason.length > MAX_REASON_LENGTH) validationErrors.reason = "Maximum 500 characters allowed.";
    if (leaveType === "Sick Leave (SL)" && leaveDays > 1 && !selectedFile) {
      validationErrors.attachment = "An attachment is required for Sick Leave longer than one day.";
    }

    setErrors(validationErrors);
    return Object.keys(validationErrors).length === 0;
  };

  const handleFileSelect = (file: File) => {
    if (!ALLOWED_FILE_TYPES.has(file.type)) {
      setUploadError("Only PDF, DOCX, JPG, JPEG and PNG files are allowed.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setUploadError("Maximum file size is 5 MB.");
      return;
    }

    clearUploadTimer();
    clearValidationErrors(["attachment"]);
    setUploadError("");
    setSelectedFile(null);
    setUploading(true);
    setUploadProgress(0);

    let progress = 0;
    uploadTimerRef.current = window.setInterval(() => {
      progress += 10;
      setUploadProgress(progress);

      if (progress >= 100) {
        clearUploadTimer();
        setUploading(false);
        setSelectedFile(file);
      }
    }, 100);
  };

  const handleRemoveFile = () => {
    clearUploadTimer();
    setSelectedFile(null);
    setUploading(false);
    setUploadProgress(0);
    setUploadError("");
  };

  const handleReset = () => {
    clearUploadTimer();
    setLeaveType("");
    setFromDate(null);
    setToDate(null);
    setReason("");
    setFirstHalf(true);
    setSecondHalf(true);
    setSelectedFile(null);
    setUploading(false);
    setUploadProgress(0);
    setUploadError("");
    setErrors({});
  };

  const handleLeaveTypeChange = (value: LeaveType) => {
    setLeaveType(value);
    clearValidationErrors(["leaveType", "attachment"]);
  };

  const handleFromDateChange = (value: Dayjs | null) => {
    setFromDate(value);
    clearValidationErrors(["fromDate", "toDate", "halfDay"]);
  };

  const handleToDateChange = (value: Dayjs | null) => {
    setToDate(value);
    clearValidationErrors(["toDate", "halfDay"]);
  };

  const handleReasonChange = (value: string) => {
    setReason(value);
    clearValidationErrors(["reason"]);
  };

  const handleHalfDayChange = (half: "first" | "second", value: boolean) => {
    if (half === "first") setFirstHalf(value);
    else setSecondHalf(value);
    clearValidationErrors(["halfDay"]);
  };

  const handleSubmit = () => {
    if (!validateForm()) return;

    window.alert(`Leave applied successfully for ${leaveDays} ${leaveDays === 1 ? "day" : "days"}.`);
    handleReset();
  };

  const showHalfDaySelector = workingDays === 1 && fromDate?.isSame(toDate, "day") === true;
  const attachmentRequired = leaveType === "Sick Leave (SL)" && leaveDays > 1;
  const canSubmit = Boolean(leaveType && fromDate && toDate) && !uploading;

  return (
    <div className="page-grid">
      <section className="glass-panel balance-panel">
        <p className="eyebrow">Available to you</p>
        <h2>Leave balance</h2>
        <div className="stack">
          {LEAVE_BALANCE.map((item) => (
            <div key={item.type} className="pill">
              <span>{item.type}</span>
              <strong>{item.balance}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="glass-panel application-panel">
        <h2>Leave application</h2>
        <p className="text-small application-intro">
          Apply for Casual Leave, Sick Leave, Restricted Holiday or Loss of Pay.
        </p>

        <LeaveForm
          leaveType={leaveType}
          leaveTypes={LEAVE_TYPES}
          fromDate={fromDate}
          toDate={toDate}
          dateDuration={leaveDays}
          minDate={minSelectableDate}
          maxDate={maxSelectableDate}
          reason={reason}
          errors={errors}
          halfDaySelection={
            <HalfDaySelector
              visible={showHalfDaySelector}
              selectedDate={fromDate}
              firstHalf={firstHalf}
              secondHalf={secondHalf}
              error={errors.halfDay}
              onFirstHalfChange={(value) => handleHalfDayChange("first", value)}
              onSecondHalfChange={(value) => handleHalfDayChange("second", value)}
            />
          }
          uploadSlot={
            <div className="field-group panel-card attachment-panel">
              <label>Attachment {attachmentRequired ? <span className="required">*</span> : "(Optional)"}</label>
              <LeaveUploader
                selectedFile={selectedFile}
                uploading={uploading}
                uploadProgress={uploadProgress}
                error={uploadError || errors.attachment}
                onFileSelect={handleFileSelect}
                onRemove={handleRemoveFile}
              />
            </div>
          }
          onLeaveTypeChange={handleLeaveTypeChange}
          onFromDateChange={handleFromDateChange}
          onToDateChange={handleToDateChange}
          onReasonChange={handleReasonChange}
        />

        <div className="action-row" style={{ marginTop: "20px" }}>
          <button type="button" className="glass-btn" onClick={handleReset}>
            Reset
          </button>
          <button type="button" className="glass-btn accent" onClick={handleSubmit} disabled={!canSubmit}>
            Submit Application
          </button>
        </div>
      </section>
    </div>
  );
};

export default LeaveApply;
