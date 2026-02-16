import React, { useState, useEffect } from 'react'
import { useNotification } from '../contexts/NotificationContext'
import * as shareService from '../services/shareService'

const ShareLinkModal = ({ file, isOpen, onClose }) => {
  const { showSuccess, showError } = useNotification()
  const [shareLink, setShareLink] = useState('')
  const [linkExpiry, setLinkExpiry] = useState('7') // days
  const [password, setPassword] = useState('')
  const [hasPassword, setHasPassword] = useState(false)
  const [permission, setPermission] = useState('read')
  const [isGenerating, setIsGenerating] = useState(false)
  const [existingShares, setExistingShares] = useState([])

  useEffect(() => {
    if (isOpen && file) {
      loadExistingShares()
      // Don't auto-generate, let user create new share
      setShareLink('')
      setPassword('')
      setHasPassword(false)
      setLinkExpiry('7')
      setPermission('read')
    }
  }, [isOpen, file])

  const loadExistingShares = async () => {
    if (!file || !file.id) return
    
    try {
      const result = await shareService.getFileShares(file.id)
      if (result.success && result.data) {
        setExistingShares(result.data.filter(s => s.is_active))
      }
    } catch (error) {
      console.error('Error loading existing shares:', error)
    }
  }

  const generateShareLink = async () => {
    if (!file || !file.id) return

    setIsGenerating(true)
    try {
      const result = await shareService.createShare(file.id, {
        password: hasPassword && password ? password : null,
        permission: permission,
        expiryDays: linkExpiry,
        maxDownloads: null
      })

      if (result.success && result.data) {
        setShareLink(result.data.shareUrl || '')
        showSuccess('Share link berhasil dibuat!')
        await loadExistingShares() // Reload shares
      } else {
        showError(result.message || 'Gagal membuat share link')
      }
    } catch (error) {
      console.error('Error creating share:', error)
      showError('Gagal membuat share link')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleRevokeShare = async (shareId) => {
    try {
      const result = await shareService.revokeShare(shareId)
      if (result.success) {
        showSuccess('Share link berhasil di-revoke')
        await loadExistingShares()
        // If current share link was revoked, clear it
        const revokedShare = existingShares.find(s => s.id === shareId)
        if (revokedShare && shareLink.includes(revokedShare.share_token)) {
          setShareLink('')
        }
      } else {
        showError(result.message || 'Gagal revoke share link')
      }
    } catch (error) {
      console.error('Error revoking share:', error)
      showError('Gagal revoke share link')
    }
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareLink).then(() => {
      showSuccess('Link berhasil disalin ke clipboard!')
    }).catch(() => {
      showError('Gagal menyalin link')
    })
  }

  if (!isOpen || !file) return null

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
          className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-white px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">
                Bagikan File
              </h3>
              <button
                onClick={onClose}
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
          <div className="bg-white px-6 py-4 max-h-96 overflow-y-auto">
            {/* Existing Shares */}
            {existingShares.length > 0 && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Share Links Aktif
                </label>
                <div className="space-y-2">
                  {existingShares.map((share) => (
                    <div key={share.id} className="flex items-center space-x-2 p-3 bg-gray-50 rounded-lg">
                      <input
                        type="text"
                        readOnly
                        value={share.share_url || `${window.location.origin}/share/${share.share_token}`}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded text-xs focus:outline-none"
                      />
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(share.share_url || `${window.location.origin}/share/${share.share_token}`)
                          showSuccess('Link berhasil disalin!')
                        }}
                        className="px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-xs"
                      >
                        Salin
                      </button>
                      <button
                        onClick={() => handleRevokeShare(share.id)}
                        className="px-3 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors text-xs"
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Create New Share */}
            <div className="mb-4 pt-4 border-t border-gray-200">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Buat Share Link Baru
              </label>
              
              {shareLink ? (
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    readOnly
                    value={shareLink}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <button
                    onClick={handleCopyLink}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                  >
                    Salin
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Permission
                    </label>
                    <select
                      value={permission}
                      onChange={(e) => setPermission(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="read">Read Only</option>
                      <option value="read-write">Read & Write</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Password (Optional)
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={hasPassword}
                        onChange={(e) => {
                          setHasPassword(e.target.checked)
                          if (!e.target.checked) setPassword('')
                        }}
                        className="w-4 h-4"
                      />
                      <span className="text-sm text-gray-600">Gunakan password</span>
                    </div>
                    {hasPassword && (
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Masukkan password"
                        className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Masa Berlaku
                    </label>
                    <select
                      value={linkExpiry}
                      onChange={(e) => setLinkExpiry(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="1">1 Hari</option>
                      <option value="3">3 Hari</option>
                      <option value="7">7 Hari</option>
                      <option value="30">30 Hari</option>
                      <option value="never">Tidak pernah kadaluarsa</option>
                    </select>
                  </div>

                  <button
                    onClick={generateShareLink}
                    disabled={isGenerating || (hasPassword && !password)}
                    className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    {isGenerating ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Membuat...
                      </>
                    ) : (
                      'Buat Share Link'
                    )}
                  </button>
                </div>
              )}
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex">
                <svg className="w-5 h-5 text-blue-600 mr-2 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-blue-700">
                  Link ini dapat diakses oleh siapa saja yang memiliki link. Pastikan Anda hanya membagikannya kepada orang yang dipercaya.
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ShareLinkModal

