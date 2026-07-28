'use client'

import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './dialog'

export interface FilePreviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  url: string;
  fileName?: string;
}

export const FilePreviewDialog: React.FC<FilePreviewDialogProps> = ({
  isOpen,
  onClose,
  url,
  fileName = 'Document'
}) => {
  const cleanUrl = (url || '').split('?')[0].toLowerCase();
  const isImage = /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(cleanUrl) || cleanUrl.includes('photo') || cleanUrl.includes('image');

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl h-[80vh] flex flex-col p-6">
        <DialogHeader>
          <DialogTitle>Document Preview</DialogTitle>
          <DialogDescription>{fileName}</DialogDescription>
        </DialogHeader>

        <div className="flex-1 w-full overflow-hidden rounded-2xl bg-black/40 border border-white/5 p-2 mt-2">
          {isImage ? (
            <div className="w-full h-full flex items-center justify-center p-4">
              <img
                src={url}
                alt="Document preview"
                className="max-w-full max-h-full object-contain rounded-lg shadow-xl"
              />
            </div>
          ) : (
            <iframe
              src={url}
              className="w-full h-full rounded-xl bg-white border-0"
              title="Document preview"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default FilePreviewDialog;
