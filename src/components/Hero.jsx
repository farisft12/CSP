import React from 'react'
import { Link } from 'react-router-dom'

const Hero = () => {
  return (
    <section id="home" className="bg-gradient-to-br from-white via-primary-50 to-white py-20 lg:py-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 text-balance">
            Simpan & Kelola File Anda dengan{' '}
            <span className="text-primary-600">Aman</span>
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 max-w-3xl mx-auto mb-10 text-balance">
            Platform cloud storage yang modern dan terpercaya untuk menyimpan, mengelola, 
            dan berbagi file Anda dengan mudah. Akses kapan saja, di mana saja.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link to="/register" className="bg-primary-600 hover:bg-primary-700 text-white px-8 py-4 rounded-lg text-lg font-semibold transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 w-full sm:w-auto text-center">
              Mulai Sekarang
            </Link>
            <Link to="/login" className="bg-white hover:bg-gray-50 text-primary-600 border-2 border-primary-600 px-8 py-4 rounded-lg text-lg font-semibold transition-all shadow-md hover:shadow-lg w-full sm:w-auto text-center">
              Login
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero

