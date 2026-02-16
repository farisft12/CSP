import React from 'react'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import Features from '../components/Features'
import Preview from '../components/Preview'
import Footer from '../components/Footer'

const Landing = () => {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <Hero />
      <Features />
      <Preview />
      <Footer />
    </div>
  )
}

export default Landing

