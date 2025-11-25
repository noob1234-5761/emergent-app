import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = ({ user, setUser }) => {
  const navigate = useNavigate();
  const [goals, setGoals] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [goalsRes, statsRes] = await Promise.all([
        axios.get(`${API}/goals`, { withCredentials: true }),
        axios.get(`${API}/stats`, { withCredentials: true })
      ]);
      setGoals(goalsRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${API}/auth/logout`, {}, { withCredentials: true });
      setUser(null);
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleDeleteGoal = async (goalId) => {
    if (!window.confirm('Are you sure you want to delete this goal?')) return;
    
    try {
      await axios.delete(`${API}/goals/${goalId}`, { withCredentials: true });
      toast.success('Goal deleted successfully');
      fetchData();
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete goal');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-100">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-teal-600"></div>
      </div>
    );
  }

  const activeGoals = goals.filter(g => !g.completed);
  const completedGoals = goals.filter(g => g.completed);

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-100">
      {/* Header */}
      <div className="bg-white/70 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-md">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h1 className="text-xl font-bold text-gray-800">SaveGoal</h1>
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button data-testid="user-menu-button" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                  <Avatar>
                    <AvatarImage src={user.picture} />
                    <AvatarFallback className="bg-teal-600 text-white">{user.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:block text-sm font-medium text-gray-700">{user.name}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleLogout} data-testid="logout-button">
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card className="bg-white/80 backdrop-blur-sm shadow-md">
              <CardContent className="p-6">
                <div className="text-sm text-gray-600 mb-1">Total Saved</div>
                <div className="text-2xl font-bold text-teal-700">${stats.total_saved.toFixed(2)}</div>
              </CardContent>
            </Card>
            <Card className="bg-white/80 backdrop-blur-sm shadow-md">
              <CardContent className="p-6">
                <div className="text-sm text-gray-600 mb-1">Total Target</div>
                <div className="text-2xl font-bold text-gray-800">${stats.total_target.toFixed(2)}</div>
              </CardContent>
            </Card>
            <Card className="bg-white/80 backdrop-blur-sm shadow-md">
              <CardContent className="p-6">
                <div className="text-sm text-gray-600 mb-1">Active Goals</div>
                <div className="text-2xl font-bold text-emerald-600">{stats.active_goals}</div>
              </CardContent>
            </Card>
            <Card className="bg-white/80 backdrop-blur-sm shadow-md">
              <CardContent className="p-6">
                <div className="text-sm text-gray-600 mb-1">Completed</div>
                <div className="text-2xl font-bold text-cyan-600">{stats.completed_goals}</div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Active Goals */}
        <div className="mb-12">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-3xl font-bold text-gray-800">Active Goals</h2>
            <Button
              data-testid="create-goal-button"
              onClick={() => navigate('/create-goal')}
              className="bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white rounded-full shadow-md button-hover"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Goal
            </Button>
          </div>

          {activeGoals.length === 0 ? (
            <Card className="bg-white/80 backdrop-blur-sm shadow-md">
              <CardContent className="p-12 text-center">
                <div className="w-20 h-20 rounded-full bg-teal-100 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-10 h-10 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">No active goals yet</h3>
                <p className="text-gray-600 mb-6">Create your first savings goal to get started</p>
                <Button
                  data-testid="create-first-goal-button"
                  onClick={() => navigate('/create-goal')}
                  className="bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white rounded-full"
                >
                  Create Goal
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeGoals.map((goal) => {
                const progress = Math.min((goal.current_amount / goal.target_amount) * 100, 100);
                return (
                  <Card
                    key={goal.id}
                    data-testid={`goal-card-${goal.id}`}
                    className="bg-white/80 backdrop-blur-sm shadow-md hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => navigate(`/goal/${goal.id}`)}
                  >
                    <CardContent className="p-6">
                      {goal.image_url && (
                        <img
                          src={goal.image_url}
                          alt={goal.name}
                          className="w-full h-40 object-cover rounded-lg mb-4"
                        />
                      )}
                      <h3 className="text-xl font-bold text-gray-800 mb-2">{goal.name}</h3>
                      {goal.description && (
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">{goal.description}</p>
                      )}
                      
                      <div className="mb-4">
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-gray-600">Progress</span>
                          <span className="font-semibold text-gray-800">{progress.toFixed(0)}%</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                        <div className="flex justify-between text-sm mt-2">
                          <span className="text-teal-600 font-semibold">${goal.current_amount.toFixed(2)}</span>
                          <span className="text-gray-600">of ${goal.target_amount.toFixed(2)}</span>
                        </div>
                      </div>

                      {goal.current_price && (
                        <div className="flex items-center justify-between p-3 bg-cyan-50 rounded-lg mb-3">
                          <span className="text-sm text-gray-600">Current Price</span>
                          <span className="text-lg font-bold text-cyan-700">${goal.current_price.toFixed(2)}</span>
                        </div>
                      )}

                      <div className="flex gap-2 mt-4">
                        <Button
                          data-testid={`view-goal-button-${goal.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/goal/${goal.id}`);
                          }}
                          className="flex-1 bg-teal-600 hover:bg-teal-700 text-white rounded-full"
                        >
                          View Details
                        </Button>
                        <Button
                          data-testid={`delete-goal-button-${goal.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteGoal(goal.id);
                          }}
                          variant="destructive"
                          className="rounded-full"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Completed Goals */}
        {completedGoals.length > 0 && (
          <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Completed Goals</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {completedGoals.map((goal) => (
                <Card
                  key={goal.id}
                  data-testid={`completed-goal-card-${goal.id}`}
                  className="bg-white/80 backdrop-blur-sm shadow-md relative overflow-hidden"
                >
                  <div className="absolute top-4 right-4 bg-emerald-500 text-white px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Completed
                  </div>
                  <CardContent className="p-6">
                    {goal.image_url && (
                      <img
                        src={goal.image_url}
                        alt={goal.name}
                        className="w-full h-40 object-cover rounded-lg mb-4 opacity-90"
                      />
                    )}
                    <h3 className="text-xl font-bold text-gray-800 mb-2">{goal.name}</h3>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Final Amount</span>
                      <span className="text-xl font-bold text-emerald-600">${goal.current_amount.toFixed(2)}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;