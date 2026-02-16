import React, { useState, useEffect } from 'react'
import * as fileService from '../services/fileService'

const MoveFileModal = ({ isOpen, onClose, file, onMove }) => {
  const [folders, setFolders] = useState([])
  const [selectedPath, setSelectedPath] = useState('/')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isOpen) {
      loadFolders()
      // Set current path as default selection (can't move to same location)
      if (file?.path) {
        setSelectedPath(file.path)
      }
    }
  }, [isOpen, file])

  const loadFolders = async () => {
    try {
      const result = await fileService.getFolderTree()
      if (result.success) {
        // Build folder tree structure for selection
        const folderList = [
          { id: 'root', name: 'My Files', path: '/', full_path: '/' }
        ]
        
        result.data.forEach(folder => {
          folderList.push({
            id: folder.id,
            name: folder.name,
            path: folder.path,
            full_path: folder.full_path
          })
        })

        setFolders(folderList)
      }
    } catch (error) {
      console.error('Error loading folders:', error)
      setError('Gagal memuat daftar folder')
    }
  }

  const handleConfirm = async () => {
    if (!file || !selectedPath) return

    // Can't move to same location
    if (selectedPath === file.path) {
      setError('File sudah berada di lokasi ini')
      return
    }

    // Can't move to its own subfolder (prevent circular reference)
    if (file.full_path && selectedPath.startsWith(file.full_path + '/')) {
      setError('Tidak dapat memindahkan folder ke dalam dirinya sendiri')
      return
    }

    setLoading(true)
    setError('')

    try {
      if (onMove) {
        await onMove(file, selectedPath)
        onClose()
      }
    } catch (error) {
      setError(error.message || 'Gagal memindahkan file')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setSelectedPath('/')
    setError('')
    onClose()
  }

  if (!isOpen || !file) return null

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      onClick={handleCancel}
    >
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        {/* Background overlay */}
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
          onClick={handleCancel}
        ></div>

        {/* Modal panel */}
        <div
          className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-white px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">
                Pindahkan File
              </h3>
              <button
                onClick={handleCancel}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="text-sm text-gray-500 mt-1">{file.name}</p>
          </div>

          {/* Content */}
          <div className="bg-white px-6 py-4">
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Pilih Folder Tujuan
              </label>
              
              <div className="border border-gray-300 rounded-lg max-h-64 overflow-y-auto">
                {folders.length === 0 ? (
                  <div className="p-4 text-center text-gray-500 text-sm">
                    Tidak ada folder tersedia
                  </div>
                ) : (
                  <div className="py-2">
                    {folders.map((folder) => {
                      // Disable current location
                      const isCurrentLocation = folder.path === file.path
                      // Disable if trying to move folder into itself
                      const isInvalid = file.full_path && folder.full_path && folder.full_path.startsWith(file.full_path + '/')

                      return (
                        <button
                          key={folder.id}
                          onClick={() => {
                            if (!isCurrentLocation && !isInvalid) {
                              setSelectedPath(folder.path === '/' ? '/' : folder.full_path || folder.path)
                              setError('')
                            }
                          }}
                          disabled={isCurrentLocation || isInvalid}
                          className={`w-full flex items-center px-4 py-2 text-sm text-left transition-colors ${
                            selectedPath === (folder.path === '/' ? '/' : folder.full_path || folder.path)
                              ? 'bg-blue-50 text-blue-700'
                              : isCurrentLocation || isInvalid
                              ? 'bg-gray-50 text-gray-400 cursor-not-allowed'
                              : 'hover:bg-gray-100 text-gray-700'
                          }`}
                        >
                          <svg className={`w-5 h-5 mr-2 ${isCurrentLocation || isInvalid ? 'text-gray-400' : 'text-yellow-600'}`} fill="currentColor" viewBox="0 0 24 24">
                            <path d="M10 4H4c-1.11 0-2 .89-2 2v12c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2h-8l-2-2z"/>
                          </svg>
                          <span className="flex-1">{folder.name}</span>
                          {isCurrentLocation && (
                            <span className="text-xs text-gray-500">(Lokasi saat ini)</span>
                          )}
                          {isInvalid && (
                            <span className="text-xs text-gray-500">(Tidak valid)</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {error && (
                <p className="mt-2 text-sm text-red-600">{error}</p>
              )}

              <p className="mt-2 text-xs text-gray-500">
                File akan dipindahkan ke folder yang dipilih. Folder dan kontennya akan ikut berpindah.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
            <button
              onClick={handleCancel}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Batal
            </button>
            <button
              onClick={handleConfirm}
              disabled={loading || selectedPath === file.path}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Memindahkan...
                </>
              ) : (
                'Pindahkan'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MoveFileModal

