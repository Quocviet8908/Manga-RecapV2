import React, { useRef } from 'react';
import { Upload, Image as ImageIcon } from 'lucide-react';

interface ImageUploaderProps {
  onUpload: (files: FileList) => void;
  disabled: boolean;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ onUpload, disabled }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0 && !disabled) {
      onUpload(e.dataTransfer.files);
    }
  };

  const handleClick = () => {
    if (!disabled && inputRef.current) {
      inputRef.current.click();
    }
  };

  return (
    <div
      onClick={handleClick}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={`
        relative group cursor-pointer border-2 border-dashed rounded-xl p-12 transition-all duration-300
        flex flex-col items-center justify-center text-center
        ${disabled 
          ? 'border-slate-700 bg-slate-900/50 opacity-50 cursor-not-allowed' 
          : 'border-slate-600 hover:border-indigo-500 bg-slate-800/30 hover:bg-slate-800/80'}
      `}
    >
      <input
        type="file"
        multiple
        accept="image/*"
        ref={inputRef}
        className="hidden"
        onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
                onUpload(e.target.files);
                // Reset value so same files can be selected again if needed
                e.target.value = '';
            }
        }}
        disabled={disabled}
      />
      
      <div className={`
        p-4 rounded-full mb-4 transition-colors duration-300
        ${disabled ? 'bg-slate-800 text-slate-600' : 'bg-slate-700 text-indigo-400 group-hover:bg-indigo-500/20 group-hover:text-indigo-300'}
      `}>
        {disabled ? <ImageIcon className="w-8 h-8" /> : <Upload className="w-8 h-8" />}
      </div>
      
      <h3 className="text-lg font-medium text-white mb-2">
        {disabled ? 'Processing...' : 'Upload Manga Pages'}
      </h3>
      <p className="text-slate-400 text-sm max-w-xs">
        Drag & drop or click to select multiple files. Images will be analyzed automatically.
      </p>
    </div>
  );
};

export default ImageUploader;
