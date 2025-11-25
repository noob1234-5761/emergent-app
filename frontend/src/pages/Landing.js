import React from 'react';
import { Button } from '@/components/ui/button';

const Landing = () => {
  const handleLogin = () => {
    const redirectUrl = `${window.location.origin}/dashboard`;
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-100 overflow-hidden">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-12">
        <nav className="flex justify-between items-center mb-16">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-lg">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-800">SaveGoal</h1>
          </div>
          <Button
            data-testid="login-button"
            onClick={handleLogin}
            className="bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white px-6 py-2 rounded-full shadow-md button-hover"
          >
            Sign In
          </Button>
        </nav>

        <div className="max-w-6xl mx-auto mt-20">
          <div className="text-center mb-12 fade-in">
            <h2 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-gray-900 mb-6 leading-tight">
              Save Smarter,
              <br />
              <span className="bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
                Reach Goals Faster
              </span>
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto mb-8">
              Track your cash savings, monitor product prices, and celebrate when you reach your goals
            </p>
            <Button
              data-testid="get-started-button"
              onClick={handleLogin}
              size="lg"
              className="bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white px-10 py-6 text-lg rounded-full shadow-xl button-hover"
            >
              Get Started Free
            </Button>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-8 mt-24 slide-up">
            <div className="bg-white/70 backdrop-blur-md rounded-3xl p-8 shadow-lg card-hover">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-100 to-emerald-100 flex items-center justify-center mb-6">
                <svg className="w-8 h-8 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-3">Cash Tracking</h3>
              <p className="text-gray-600">Track every dollar saved manually or update your running balance anytime</p>
            </div>

            <div className="bg-white/70 backdrop-blur-md rounded-3xl p-8 shadow-lg card-hover">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-100 to-blue-100 flex items-center justify-center mb-6">
                <svg className="w-8 h-8 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-3">Price Monitoring</h3>
              <p className="text-gray-600">Automatically track product prices and get notified when prices drop</p>
            </div>

            <div className="bg-white/70 backdrop-blur-md rounded-3xl p-8 shadow-lg card-hover">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-100 to-green-100 flex items-center justify-center mb-6">
                <svg className="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-3">Multiple Goals</h3>
              <p className="text-gray-600">Save for multiple products or custom goals simultaneously</p>
            </div>
          </div>

          {/* CTA Section */}
          <div className="mt-32 mb-20 text-center">
            <div className="bg-gradient-to-r from-teal-600 to-emerald-600 rounded-3xl p-12 shadow-2xl">
              <h3 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                Start Saving Today
              </h3>
              <p className="text-teal-50 text-lg mb-8 max-w-2xl mx-auto">
                Join thousands tracking their savings goals and building better financial habits
              </p>
              <Button
                data-testid="cta-get-started-button"
                onClick={handleLogin}
                size="lg"
                className="bg-white text-teal-700 hover:bg-gray-50 px-10 py-6 text-lg rounded-full shadow-xl button-hover font-semibold"
              >
                Get Started Free
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;