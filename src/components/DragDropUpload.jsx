import React, { useCallback, useState, useRef, useEffect } from 'react'
import { useNotification } from '../contexts/NotificationContext'
import CreateFolderModal from './CreateFolderModal'

const DragDropUpload = ({ onUpload, onFolderCreate }) => {
  const { showSuccess, showError } = useNotification()
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false)
  const [dragCounter, setDragCounter] = useState(0)
  const dropZoneRef = useRef(null)

  const handleDragEnter = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    
    // Hanya terima file, bukan URL atau text
    if (e.dataTransfer.types.includes('Files')) {
      setDragCounter(prev => prev + 1)
      setIsDragging(true)
    }
  }, [])

  const handleDragLeave = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    
    setDragCounter(prev => {
      const newCounter = prev - 1
      if (newCounter === 0) {
        setIsDragging(false)
      }
      return newCounter
    })
  }, [])

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    
    // Set dropEffect untuk visual feedback
    if (e.dataTransfer.types.includes('Files')) {
      e.dataTransfer.dropEffect = 'copy'
    }
  }, [])

  const handleDrop = useCallback(async (e) => {
    e.preventDefault()
    e.stopPropagation()
    
    setDragCounter(0)
    setIsDragging(false)

    const files = Array.from(e.dataTransfer.files)
    if (files.length === 0) return

    await handleFiles(files)
  }, [])

  const handleFileInput = useCallback(async (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return

    await handleFiles(files)
    // Reset input
    e.target.value = ''
  }, [])

  const handleFiles = async (files) => {
    if (!files || files.length === 0) return
    
    setIsUploading(true)
    let successCount = 0
    let errorCount = 0
    
    try {
      // Upload semua file
      const uploadPromises = Array.from(files).map(async (file) => {
        try {
          if (onUpload) {
            await onUpload(file)
            successCount++
          }
        } catch (error) {
          console.error(`Error uploading ${file.name}:`, error)
          errorCount++
        }
      })
      
      await Promise.all(uploadPromises)
      
      if (successCount > 0) {
        showSuccess(`${successCount} file berhasil diupload${errorCount > 0 ? `, ${errorCount} gagal` : ''}`)
      } else if (errorCount > 0) {
        showError(`Gagal mengupload ${errorCount} file`)
      }
    } catch (error) {
      console.error('Upload error:', error)
      showError('Gagal mengupload file')
    } finally {
      setIsUploading(false)
    }
  }

  const handleCreateFolder = () => {
    setShowCreateFolderModal(true)
  }

  const handleFolderCreate = (folderName) => {
    if (onFolderCreate) {
      onFolderCreate(folderName)
    }
  }

  return (
    <div className="mb-6">
      {/* Drag & Drop Zone */}
      <div
        ref={dropZoneRef}
        className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-all duration-200 ${
          isDragging
            ? 'border-blue-500 bg-blue-50 scale-105 shadow-lg'
            : 'border-gray-300 bg-white hover:border-blue-400 hover:bg-gray-50'
        } ${isUploading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          type="file"
          multiple
          className="hidden"
          id="file-upload"
          onChange={handleFileInput}
          disabled={isUploading}
        />
        
        {isUploading ? (
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-gray-600 font-medium">Mengupload file...</p>
            <p className="text-sm text-gray-500 mt-1">Mohon tunggu</p>
          </div>
        ) : isDragging ? (
          <div className="flex flex-col items-center">
            <svg
              className="w-20 h-20 text-blue-500 mb-4 animate-bounce"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <p className="text-xl font-bold text-blue-600 mb-2">
              Lepaskan file di sini
            </p>
            <p className="text-sm text-blue-500">
              File akan langsung diupload
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <svg
              className="w-16 h-16 text-gray-400 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <p className="text-lg font-medium text-gray-700 mb-2">
              Drag & drop file di sini
            </p>
            <p className="text-sm text-gray-500 mb-4">
              atau klik untuk memilih file
            </p>
            <label
              htmlFor="file-upload"
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer shadow-sm hover:shadow-md"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Pilih File
            </label>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2 mt-4">
        <button
          onClick={handleCreateFolder}
          disabled={isUploading}
          className="flex items-center px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Buat Folder
        </button>
      </div>

      {/* Create Folder Modal */}
      <CreateFolderModal
        isOpen={showCreateFolderModal}
        onClose={() => setShowCreateFolderModal(false)}
        onCreate={handleFolderCreate}
      />
    </div>
  )
}

export default DragDropUpload

