import React, { useState, useEffect } from 'react'

const PreviewModal = ({ file, isOpen, onClose }) => {
  const [previewUrl, setPreviewUrl] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isOpen && file && file.id && !file.is_folder && file.type !== 'folder') {
      setLoading(true)
      // Generate preview URL using preview endpoint
      const token = localStorage.getItem('token')
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'
      
      const url = `${API_URL}/api/files/${file.id}/preview`
      
      // Create blob URL from preview endpoint
      fetch(url, {
        headers: {
          'Authorization': token ? `Bearer ${token}` : ''
        }
      })
        .then(response => {
          if (response.ok) {
            return response.blob()
          }
          throw new Error('Failed to load file preview')
        })
        .then(blob => {
          const blobUrl = window.URL.createObjectURL(blob)
          setPreviewUrl(blobUrl)
          setLoading(false)
        })
        .catch(error => {
          console.error('Error loading preview:', error)
          setPreviewUrl(null)
          setLoading(false)
        })
    } else {
      setPreviewUrl(null)
    }

    // Cleanup blob URL when component unmounts or file changes
    return () => {
      if (previewUrl) {
        window.URL.revokeObjectURL(previewUrl)
      }
    }
  }, [isOpen, file])

  if (!isOpen || !file) return null

  const getFileIcon = (fileName) => {
    const ext = fileName.split('.').pop()?.toLowerCase()
    const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg']
    const pdfExts = ['pdf']
    const docExts = ['doc', 'docx']
    const excelExts = ['xls', 'xlsx']
    const videoExts = ['mp4', 'avi', 'mov', 'wmv', 'mkv']
    const audioExts = ['mp3', 'wav', 'ogg', 'm4a']

    if (imageExts.includes(ext)) {
      return (
        <div className="w-full bg-gray-900 rounded-lg flex items-center justify-center overflow-hidden" style={{ minHeight: '500px', maxHeight: '80vh' }}>
          {loading ? (
            <div className="text-white">Loading...</div>
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt={fileName}
              className="max-w-full max-h-full object-contain"
              onError={(e) => {
                e.target.src = `https://via.placeholder.com/800x600?text=${encodeURIComponent(fileName)}`
              }}
            />
          ) : (
            <div className="text-white">Preview tidak tersedia</div>
          )}
        </div>
      )
    }

    if (pdfExts.includes(ext)) {
      return (
        <div className="w-full h-96 bg-red-50 rounded-lg flex items-center justify-center">
          <div className="text-center">
            <svg className="w-24 h-24 text-red-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            <p className="text-gray-600">PDF Preview</p>
            <p className="text-sm text-gray-500 mt-2">{fileName}</p>
            {previewUrl && (
              <div className="mt-4">
                <iframe 
                  src={previewUrl} 
                  className="w-full h-96 border border-gray-300 rounded"
                  title={fileName}
                />
              </div>
            )}
          </div>
        </div>
      )
    }

    if (videoExts.includes(ext)) {
      return (
        <div className="w-full bg-gray-900 rounded-lg flex items-center justify-center p-4" style={{ minHeight: '500px', maxHeight: '80vh' }}>
          {loading ? (
            <div className="text-white">Loading video...</div>
          ) : previewUrl ? (
            <video
              src={previewUrl}
              controls
              className="max-w-full max-h-full rounded-lg"
              style={{ maxHeight: '80vh' }}
            >
              Browser Anda tidak mendukung video player.
            </video>
          ) : (
            <div className="text-white">Video preview tidak tersedia</div>
          )}
        </div>
      )
    }

    if (audioExts.includes(ext)) {
      return (
        <div className="w-full bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg flex items-center justify-center p-8" style={{ minHeight: '400px' }}>
          <div className="text-center w-full max-w-md">
            <div className="w-32 h-32 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
              <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
            </div>
            <p className="text-lg font-medium text-gray-900 mb-2">{fileName}</p>
            {loading ? (
              <div className="text-gray-600 mt-6">Loading audio...</div>
            ) : previewUrl ? (
              <audio src={previewUrl} controls className="w-full mt-6">
                Browser Anda tidak mendukung audio player.
              </audio>
            ) : (
              <div className="text-gray-600 mt-6">Audio preview tidak tersedia</div>
            )}
          </div>
        </div>
      )
    }

    // Default icon untuk file lainnya
    return (
      <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <svg className="w-24 h-24 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-gray-600">Preview tidak tersedia</p>
          <p className="text-sm text-gray-500 mt-2">{fileName}</p>
        </div>
      </div>
    )
  }

  const formatFileSize = (bytes) => {
    if (!bytes) return '-'
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
  }

  const formatDate = (dateString) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      onClick={onClose}
    >
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        {/* Background overlay */}
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
          onClick={onClose}
        ></div>

        {/* Modal panel */}
        <div
          className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-white px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-medium text-gray-900 truncate">
                {file.name}
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                {formatFileSize(file.size)} • {formatDate(file.date)}
              </p>
            </div>
            <button
              onClick={onClose}
              className="ml-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="bg-white px-6 py-4">
            {getFileIcon(file.name)}
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Tutup
            </button>
            <button
              onClick={() => {
                // Download file using download endpoint
                if (file.id) {
                  const token = localStorage.getItem('token')
                  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'
                  const downloadUrl = `${API_URL}/api/files/${file.id}/download`
                  
                  fetch(downloadUrl, {
                    headers: {
                      'Authorization': token ? `Bearer ${token}` : ''
                    }
                  })
                    .then(response => response.blob())
                    .then(blob => {
                      const url = window.URL.createObjectURL(blob)
                      const link = document.createElement('a')
                      link.href = url
                      link.download = file.name
                      document.body.appendChild(link)
                      link.click()
                      document.body.removeChild(link)
                      window.URL.revokeObjectURL(url)
                    })
                    .catch(error => {
                      console.error('Error downloading file:', error)
                      alert('Gagal mendownload file')
                    })
                }
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Download
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PreviewModal

