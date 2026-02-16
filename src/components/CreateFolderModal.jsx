import React, { useState, useEffect, useRef } from 'react'

const CreateFolderModal = ({ isOpen, onClose, onCreate, title = 'Buat Folder Baru', initialValue = '', placeholder = 'Masukkan nama folder' }) => {
  const [folderName, setFolderName] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      setFolderName(initialValue || '')
      setError('')
      // Focus input setelah modal terbuka
      setTimeout(() => {
        inputRef.current?.focus()
        // Select all text jika initialValue ada (untuk rename)
        if (initialValue) {
          inputRef.current?.select()
        }
      }, 100)
    }
  }, [isOpen, initialValue])

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmedName = folderName.trim()

    if (!trimmedName) {
      setError('Nama folder tidak boleh kosong')
      return
    }

    if (trimmedName.length > 100) {
      setError('Nama folder maksimal 100 karakter')
      return
    }

    // Validasi karakter yang tidak diizinkan
    const invalidChars = /[<>:"/\\|?*]/
    if (invalidChars.test(trimmedName)) {
      setError('Nama folder tidak boleh mengandung karakter: < > : " / \\ | ? *')
      return
    }

    onCreate(trimmedName)
    onClose()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm"
      onClick={onClose}
      onKeyDown={handleKeyDown}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-md transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="px-6 py-4">
          <div className="mb-4">
            <label htmlFor="folder-name" className="block text-sm font-medium text-gray-700 mb-2">
              {initialValue ? 'Nama File' : 'Nama Folder'}
            </label>
            <input
              ref={inputRef}
              id="folder-name"
              type="text"
              value={folderName}
              onChange={(e) => {
                setFolderName(e.target.value)
                setError('')
              }}
              placeholder={placeholder}
              className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all ${
                error ? 'border-red-300 bg-red-50' : 'border-gray-300 bg-white'
              }`}
              autoComplete="off"
            />
            {error && (
              <p className="mt-2 text-sm text-red-600 flex items-center">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </p>
            )}
            <p className="mt-2 text-xs text-gray-500">
              {folderName.length}/100 karakter
            </p>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
            >
              {initialValue ? 'Simpan' : 'Buat Folder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default CreateFolderModal

