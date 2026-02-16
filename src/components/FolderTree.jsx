import React, { useState } from 'react'
import CreateFolderModal from './CreateFolderModal'

const FolderTree = ({ folders, currentPath, onFolderSelect, onCreateFolder }) => {
  const [expandedFolders, setExpandedFolders] = useState({})
  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false)

  const toggleFolder = (folderId) => {
    setExpandedFolders(prev => ({
      ...prev,
      [folderId]: !prev[folderId]
    }))
  }

  const renderFolder = (folder, level = 0) => {
    const isExpanded = expandedFolders[folder.id]
    const hasChildren = folder.children && folder.children.length > 0
    const isActive = currentPath === folder.path

    return (
      <div key={folder.id} className="select-none">
        <div
          className={`flex items-center py-2 px-3 rounded-lg cursor-pointer transition-colors ${
            isActive
              ? 'bg-primary-100 text-primary-700'
              : 'hover:bg-gray-100 text-gray-700'
          }`}
          style={{ paddingLeft: `${level * 1.5 + 0.75}rem` }}
          onClick={() => {
            if (hasChildren) {
              toggleFolder(folder.id)
            }
            if (onFolderSelect) {
              onFolderSelect(folder)
            }
          }}
        >
          {hasChildren ? (
            <svg
              className={`w-4 h-4 mr-2 transition-transform ${isExpanded ? 'transform rotate-90' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          ) : (
            <div className="w-4 h-4 mr-2"></div>
          )}
          <svg className="w-5 h-5 mr-2 text-yellow-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M10 4H4c-1.11 0-2 .89-2 2v12c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2h-8l-2-2z"/>
          </svg>
          <span className="text-sm font-medium truncate flex-1">{folder.name}</span>
        </div>
        {hasChildren && isExpanded && (
          <div>
            {folder.children.map(child => renderFolder(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  const quickAccessItems = [
    {
      name: 'My Files',
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M10 4H4c-1.11 0-2 .89-2 2v12c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2h-8l-2-2z"/>
        </svg>
      ),
      path: '/',
      color: 'text-blue-600'
    },
    {
      name: 'Shared with me',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      path: '/shared',
      color: 'text-green-600'
    },
    {
      name: 'Recent',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      path: '/recent',
      color: 'text-purple-600'
    },
    {
      name: 'Starred',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
        </svg>
      ),
      path: '/starred',
      color: 'text-yellow-600'
    },
    {
      name: 'Trash',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      ),
      path: '/trash',
      color: 'text-red-600'
    }
  ]

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 h-full overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900">Quick Access</h3>
        <button
          onClick={() => setShowCreateFolderModal(true)}
          className="text-primary-600 hover:text-primary-700 text-sm font-medium p-1 rounded-lg hover:bg-primary-50 transition-colors"
          title="Buat folder baru"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>

      {/* Quick Access Items */}
      <div className="space-y-1 mb-6">
        {quickAccessItems.map((item) => {
          const isActive = currentPath === item.path
          return (
            <div
              key={item.path}
              className={`flex items-center py-2 px-3 rounded-lg cursor-pointer transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'hover:bg-gray-100 text-gray-700'
              }`}
              onClick={() => onFolderSelect && onFolderSelect({ id: item.path, name: item.name, path: item.path })}
            >
              <span className={`${item.color} mr-2`}>
                {item.icon}
              </span>
              <span className="text-sm font-medium">{item.name}</span>
            </div>
          )
        })}
      </div>

      {/* Folders Section */}
      <div className="mb-4">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Folders</h3>
      </div>
      <div className="space-y-1">
        {/* Root folder */}
        <div
          className={`flex items-center py-2 px-3 rounded-lg cursor-pointer transition-colors ${
            currentPath === '/' || currentPath === ''
              ? 'bg-primary-100 text-primary-700'
              : 'hover:bg-gray-100 text-gray-700'
          }`}
          onClick={() => onFolderSelect && onFolderSelect({ id: 'root', name: 'Semua File', path: '/' })}
        >
          <svg className="w-5 h-5 mr-2 text-yellow-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M10 4H4c-1.11 0-2 .89-2 2v12c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2h-8l-2-2z"/>
          </svg>
          <span className="text-sm font-medium">Semua File</span>
        </div>
        {folders.map(folder => renderFolder(folder))}
      </div>

      {/* Create Folder Modal */}
      <CreateFolderModal
        isOpen={showCreateFolderModal}
        onClose={() => setShowCreateFolderModal(false)}
        onCreate={(folderName) => {
          if (onCreateFolder) {
            onCreateFolder(folderName)
          }
        }}
      />
    </div>
  )
}

export default FolderTree

