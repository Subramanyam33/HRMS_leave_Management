import type { ChangeEvent } from "react";

interface LeaveUploaderProps {
  selectedFile: File | null;
  uploading: boolean;
  uploadProgress: number;
  error?: string;

  onFileSelect: (file: File) => void;
  onRemove: () => void;
}

const LeaveUploader = ({
  selectedFile,
  uploading,
  uploadProgress,
  error,
  onFileSelect,
  onRemove,
}: LeaveUploaderProps) => {
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    onFileSelect(file);
  };

  return (
    <div className="dropzone">
      <div className="dropzone-icon">⬆</div>
      <h3>Upload Attachment</h3>
      <p className="text-small">Supported Formats: PDF • DOCX • JPG • JPEG • PNG</p>
      <p className="text-small">Maximum File Size: 5 MB</p>

      <label className="glass-btn accent">
        Browse File
        <input type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" onChange={handleFileChange} />
      </label>

      {uploading && (
        <div style={{ width: "100%" }}>
          <div className="progress">
            <span style={{ width: `${uploadProgress}%` }} />
          </div>
          <p className="text-small" style={{ textAlign: "center", marginTop: "8px" }}>
            Uploading {uploadProgress}%
          </p>
        </div>
      )}

      {selectedFile && !uploading && (
        <div className="upload-preview">
          <div>
            <strong>{selectedFile.name}</strong>
            <p className="text-small">{(selectedFile.size / 1024).toFixed(2)} KB</p>
          </div>
          <button type="button" className="glass-btn" onClick={onRemove}>
            Remove
          </button>
        </div>
      )}

      {error && <div className="status error">{error}</div>}
    </div>
  );
};

export default LeaveUploader;