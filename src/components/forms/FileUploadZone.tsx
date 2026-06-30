import React, { useRef, useState } from 'react';

interface FileUploadZoneProps {
  onFileSelected: (file: File) => void;
  accept?: string;
  placeholder?: string;
}

export const FileUploadZone: React.FC<FileUploadZoneProps> = ({
  onFileSelected,
  accept = 'image/*',
  placeholder = 'Supports Images, Videos, Voice, and Text files'
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState<boolean>(false);

  const handleFile = (file: File) => {
    setSelectedFile(file);
    onFileSelected(file);
    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const clearFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div
      onClick={() => fileInputRef.current?.click()}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      className={`border-2 border-dashed transition duration-200 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer min-h-[160px] relative ${
        isDragActive ? 'border-emerald-500 bg-emerald-50/50' : 'border-slate-200 hover:border-emerald-500 bg-slate-50'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
      />

      {selectedFile ? (
        <div className="text-center space-y-2 w-full">
          {previewUrl ? (
            <div className="relative w-24 h-24 mx-auto rounded-xl overflow-hidden border border-slate-200">
              <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
            </div>
          ) : (
            <span className="text-3xl">📁</span>
          )}
          <div className="text-sm font-medium text-slate-700 truncate max-w-[250px] mx-auto">
            {selectedFile.name}
          </div>
          <button
            onClick={clearFile}
            className="text-xs text-rose-600 hover:text-rose-700 font-medium bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-100 transition duration-150 cursor-pointer"
          >
            Change File
          </button>
        </div>
      ) : (
        <>
          <span className="text-3xl mb-2">📸</span>
          <p className="text-sm font-medium text-slate-700">Drag & drop files here, or click to upload</p>
          <p className="text-xs text-slate-500 mt-1">{placeholder}</p>
        </>
      )}
    </div>
  );
};

