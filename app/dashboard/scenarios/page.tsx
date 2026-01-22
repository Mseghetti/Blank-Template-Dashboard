'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { PageHeader, SummaryCard, DataCard, ActionBar, ActionBarGroup, EmptyState } from '@/components/ops';
import {
  Sparkles,
  Target,
  Trophy,
  Users,
  Clock,
  BookOpen,
  Plus,
  Play,
  CheckCircle,
  Star,
  Filter,
  Calendar,
  Mic,
  ThumbsUp,
  Lightbulb,
  FileAudio,
} from 'lucide-react';
import { format } from 'date-fns';

interface JobRecording {
  id: string;
  entry_date: string;
  driver: string | null;
  truck_num: number;
  transcript: string | null;
  summary: string | null;
  highlights: string[] | null;
  improvements: string[] | null;
  tips: string[] | null;
  score: number | null;
  score_reason: string | null;
  total_revenue: number | null;
  total_jobs: number | null;
  hours_worked: number | null;
  created_at: string;
}

interface Scenario {
  id: string;
  title: string;
  description: string | null;
  category: string;
  difficulty: number;
  est_minutes: number | null;
  content: any;
  created_at: string;
}

interface ScenarioRun {
  id: string;
  scenario_id: string;
  user_id: string;
  score: number | null;
  completed_at: string | null;
  scenarios?: { title: string; category: string } | null;
  users?: { full_name: string; role: string } | null;
}

interface LeaderboardEntry {
  userId: string;
  name: string;
  role: string | null;
  attempts: number;
  avgScore: number;
  totalScore: number;
}

const CATEGORIES = ['sales', 'service', 'safety', 'communication', 'compliance'];
const DIFFICULTY_LABELS = ['Beginner', 'Easy', 'Medium', 'Hard', 'Expert'];

export default function ScenariosPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading...</p>
        </div>
      </div>
    );
  }

  // Check if user is crew (limited view)
  const isCrew = profile?.role === 'Truck Crew';

  const [loading, setLoading] = useState(true);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [recentRuns, setRecentRuns] = useState<ScenarioRun[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [jobRecordings, setJobRecordings] = useState<JobRecording[]>([]);
  const [selectedRecording, setSelectedRecording] = useState<JobRecording | null>(null);
  
  // Filters
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState({
    start: (() => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().split('T')[0]; })(),
    end: new Date().toISOString().split('T')[0],
  });

  // Create scenario dialog
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newScenario, setNewScenario] = useState({
    title: '',
    description: '',
    category: 'sales',
    difficulty: 3,
    est_minutes: 10,
    prompt: '',
    ideal_response: '',
  });
  const [creating, setCreating] = useState(false);

  // Run scenario dialog
  const [showRunDialog, setShowRunDialog] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null);
  const [runScore, setRunScore] = useState<number>(5);
  const [runNotes, setRunNotes] = useState('');
  const [submittingRun, setSubmittingRun] = useState(false);

  // Hardcoded org ID for Two Dudes
  const TWODUDES_ORG_ID = '9785cd7d-595f-4cdf-9bd5-3fe188d0230b';
  const orgId = profile?.organization_id || TWODUDES_ORG_ID;

  useEffect(() => {
    loadData();
  }, [orgId, dateRange]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load scenarios
      const { data: scenariosData, error: scenariosError } = await supabase
        .from('scenarios')
        .select('*')
        .eq('organization_id', orgId)
        .order('created_at', { ascending: false });

      if (scenariosError) throw scenariosError;
      setScenarios(scenariosData || []);

      // Load recent runs with user and scenario info
      const { data: runsData, error: runsError } = await supabase
        .from('user_training')
        .select(`
          id,
          scenario_id,
          user_id,
          score,
          completed_at,
          scenarios:scenario_id ( title, category ),
          users:user_id ( full_name, role )
        `)
        .eq('organization_id', orgId)
        .gte('completed_at', dateRange.start)
        .lte('completed_at', `${dateRange.end} 23:59:59`)
        .order('completed_at', { ascending: false })
        .limit(50);

      if (runsError) throw runsError;
      const transformedRuns: ScenarioRun[] = (runsData || []).map((run: any) => ({
        id: run.id,
        scenario_id: run.scenario_id,
        user_id: run.user_id,
        score: run.score,
        completed_at: run.completed_at,
        scenarios: Array.isArray(run.scenarios) ? run.scenarios[0] : run.scenarios,
        users: Array.isArray(run.users) ? run.users[0] : run.users,
      }));
      setRecentRuns(transformedRuns);

      // Build leaderboard from runs
      const userMap = new Map<string, LeaderboardEntry>();
      (runsData || []).forEach((run: any) => {
        const userId = run.user_id;
        const userName = run.users?.full_name || 'Unknown';
        const userRole = run.users?.role || null;
        
        if (!userMap.has(userId)) {
          userMap.set(userId, {
            userId,
            name: userName,
            role: userRole,
            attempts: 0,
            avgScore: 0,
            totalScore: 0,
          });
        }
        
        const entry = userMap.get(userId)!;
        entry.attempts += 1;
        if (typeof run.score === 'number') {
          entry.totalScore += run.score;
        }
      });

      // Calculate averages and sort
      const leaderboardData = Array.from(userMap.values())
        .map(entry => ({
          ...entry,
          avgScore: entry.attempts > 0 ? entry.totalScore / entry.attempts : 0,
        }))
        .sort((a, b) => b.avgScore - a.avgScore);

      setLeaderboard(leaderboardData);

      // Load job recordings
      const { data: recordingsData, error: recordingsError } = await supabase
        .from('job_recordings')
        .select('*')
        .eq('organization_id', orgId)
        .gte('entry_date', dateRange.start)
        .lte('entry_date', dateRange.end)
        .order('created_at', { ascending: false })
        .limit(50);

      if (!recordingsError) {
        setJobRecordings(recordingsData || []);
      }
    } catch (error) {
      console.error('Error loading scenarios data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateScenario = async () => {
    if (!newScenario.title.trim()) {
      alert('Please enter a scenario title');
      return;
    }

    setCreating(true);
    try {
      const { error } = await supabase.from('scenarios').insert({
        organization_id: orgId,
        title: newScenario.title,
        description: newScenario.description || null,
        category: newScenario.category,
        difficulty: newScenario.difficulty,
        est_minutes: newScenario.est_minutes,
        content: {
          prompt: newScenario.prompt,
          ideal_response: newScenario.ideal_response,
        },
        created_by: profile?.id || null,
      });

      if (error) throw error;

      setShowCreateDialog(false);
      setNewScenario({
        title: '',
        description: '',
        category: 'sales',
        difficulty: 3,
        est_minutes: 10,
        prompt: '',
        ideal_response: '',
      });
      loadData();
    } catch (error) {
      console.error('Error creating scenario:', error);
      alert('Failed to create scenario. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const handleRunScenario = (scenario: Scenario) => {
    setSelectedScenario(scenario);
    setRunScore(5);
    setRunNotes('');
    setShowRunDialog(true);
  };

  const handleSubmitRun = async () => {
    if (!selectedScenario || !profile?.id) return;

    setSubmittingRun(true);
    try {
      const { error } = await supabase.from('user_training').insert({
        organization_id: orgId,
        scenario_id: selectedScenario.id,
        user_id: profile.id,
        score: runScore,
        completed_at: new Date().toISOString(),
        response_data: { notes: runNotes },
      });

      if (error) throw error;

      setShowRunDialog(false);
      setSelectedScenario(null);
      loadData();
    } catch (error) {
      console.error('Error submitting run:', error);
      alert('Failed to submit run. Please try again.');
    } finally {
      setSubmittingRun(false);
    }
  };

  const filteredScenarios = categoryFilter === 'all' 
    ? scenarios 
    : scenarios.filter(s => s.category === categoryFilter);

  const totalRuns = recentRuns.length;
  const avgScore = recentRuns.length > 0 
    ? recentRuns.reduce((sum, r) => sum + (r.score || 0), 0) / recentRuns.filter(r => r.score !== null).length 
    : 0;

  const topPerformer = leaderboard[0];

  // For crew, filter leaderboard and history to only show their own data
  const displayLeaderboard = isCrew 
    ? leaderboard.filter(entry => entry.userId === profile?.id)
    : leaderboard;
  
  const displayRecentRuns = isCrew
    ? recentRuns.filter(run => run.user_id === profile?.id)
    : recentRuns;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isCrew ? "Training Scenarios" : "Scenarios"}
        subtitle={isCrew ? "Practice and improve your skills" : "Practice sales, service, and safety scenarios with your team"}
        actions={
          !isCrew && (
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700">
                <Plus className="w-4 h-4 mr-2" />
                New Scenario
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create New Scenario</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label className="text-xs text-slate-500">Title</Label>
                  <Input
                    value={newScenario.title}
                    onChange={(e) => setNewScenario(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., Price Objection Handling"
                    className="mt-1"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-slate-500">Category</Label>
                    <Select 
                      value={newScenario.category} 
                      onValueChange={(v) => setNewScenario(prev => ({ ...prev, category: v }))}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map(cat => (
                          <SelectItem key={cat} value={cat} className="capitalize">{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">Difficulty</Label>
                    <Select 
                      value={String(newScenario.difficulty)} 
                      onValueChange={(v) => setNewScenario(prev => ({ ...prev, difficulty: parseInt(v) }))}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5].map(d => (
                          <SelectItem key={d} value={String(d)}>{DIFFICULTY_LABELS[d - 1]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Description</Label>
                  <Textarea
                    value={newScenario.description}
                    onChange={(e) => setNewScenario(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Brief description of the scenario..."
                    className="mt-1"
                    rows={2}
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Scenario Prompt</Label>
                  <Textarea
                    value={newScenario.prompt}
                    onChange={(e) => setNewScenario(prev => ({ ...prev, prompt: e.target.value }))}
                    placeholder="The customer says: 'That's way too expensive, I can get it done cheaper elsewhere...'"
                    className="mt-1"
                    rows={3}
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Ideal Response (for reference)</Label>
                  <Textarea
                    value={newScenario.ideal_response}
                    onChange={(e) => setNewScenario(prev => ({ ...prev, ideal_response: e.target.value }))}
                    placeholder="The ideal way to handle this scenario..."
                    className="mt-1"
                    rows={3}
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleCreateScenario} 
                    disabled={creating}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    {creating ? 'Creating...' : 'Create Scenario'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          )
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="Total Scenarios"
          value={scenarios.length}
          subtitle="Available to practice"
          icon={BookOpen}
          variant="default"
        />
        <SummaryCard
          title="Runs This Period"
          value={totalRuns}
          subtitle={`${dateRange.start} to ${dateRange.end}`}
          icon={Play}
          variant="primary"
        />
        <SummaryCard
          title="Avg Score"
          value={avgScore > 0 ? `${avgScore.toFixed(1)}/10` : '-'}
          subtitle="Team average"
          icon={Target}
          variant="default"
        />
        <SummaryCard
          title="Top Performer"
          value={topPerformer?.name || '-'}
          subtitle={topPerformer ? `${topPerformer.avgScore.toFixed(1)}/10 avg` : 'No data yet'}
          icon={Trophy}
          variant="success"
        />
      </div>

      <Tabs defaultValue={isCrew ? "scenarios" : "job-reviews"} className="space-y-6">
        <TabsList className="bg-slate-100 p-1">
          {!isCrew && (
            <TabsTrigger value="job-reviews" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Mic className="w-4 h-4 mr-1.5" />
              Job Reviews
            </TabsTrigger>
          )}
          <TabsTrigger value="scenarios" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
            Scenarios
          </TabsTrigger>
          <TabsTrigger value="leaderboard" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
            {isCrew ? "My Scores" : "Leaderboard"}
          </TabsTrigger>
          <TabsTrigger value="history" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
            {isCrew ? "My History" : "Run History"}
          </TabsTrigger>
        </TabsList>

        {/* Job Reviews Tab */}
        <TabsContent value="job-reviews" className="space-y-4">
          <DataCard 
            title="Job Recording Reviews" 
            subtitle={`AI-analyzed recordings from ${dateRange.start} to ${dateRange.end}`}
            noPadding
          >
            {jobRecordings.length === 0 ? (
              <EmptyState
                icon={FileAudio}
                title="No job recordings yet"
                description="Upload audio recordings in Daily Entry to get AI-powered feedback on job performance."
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {jobRecordings.map((recording) => (
                  <div
                    key={recording.id}
                    className="p-5 hover:bg-slate-50/50 transition-colors cursor-pointer"
                    onClick={() => setSelectedRecording(selectedRecording?.id === recording.id ? null : recording)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          (recording.score || 0) >= 7 ? 'bg-emerald-100 text-emerald-700' :
                          (recording.score || 0) >= 5 ? 'bg-amber-100 text-amber-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          <Star className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {recording.driver || 'Unknown Driver'} - Truck #{recording.truck_num}
                          </p>
                          <p className="text-sm text-slate-500">
                            {format(new Date(recording.entry_date), 'MMM d, yyyy')} • {recording.total_jobs} jobs • ${recording.total_revenue?.toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                          <span className="text-lg font-bold text-slate-900">{recording.score || '-'}</span>
                          <span className="text-slate-400 text-sm">/10</span>
                        </div>
                      </div>
                    </div>

                    {/* Expanded Details */}
                    {selectedRecording?.id === recording.id && (
                      <div className="mt-4 space-y-4 pt-4 border-t border-slate-200">
                        {/* Summary */}
                        {recording.summary && (
                          <div className="p-3 bg-blue-50 rounded-lg">
                            <p className="text-xs font-semibold text-blue-600 mb-1">Summary</p>
                            <p className="text-sm text-slate-700">{recording.summary}</p>
                          </div>
                        )}

                        {/* Highlights */}
                        {recording.highlights && recording.highlights.length > 0 && (
                          <div className="p-3 bg-emerald-50 rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                              <ThumbsUp className="w-4 h-4 text-emerald-600" />
                              <p className="text-xs font-semibold text-emerald-600">What Went Well</p>
                            </div>
                            <ul className="space-y-1">
                              {recording.highlights.map((item, i) => (
                                <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                                  <span className="text-emerald-500">✓</span> {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Improvements */}
                        {recording.improvements && recording.improvements.length > 0 && (
                          <div className="p-3 bg-amber-50 rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                              <Target className="w-4 h-4 text-amber-600" />
                              <p className="text-xs font-semibold text-amber-600">Areas for Improvement</p>
                            </div>
                            <ul className="space-y-1">
                              {recording.improvements.map((item, i) => (
                                <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                                  <span className="text-amber-500">→</span> {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Tips */}
                        {recording.tips && recording.tips.length > 0 && (
                          <div className="p-3 bg-violet-50 rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                              <Lightbulb className="w-4 h-4 text-violet-600" />
                              <p className="text-xs font-semibold text-violet-600">Pro Tips</p>
                            </div>
                            <ul className="space-y-1">
                              {recording.tips.map((item, i) => (
                                <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                                  <span className="text-violet-500">💡</span> {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Transcript */}
                        {recording.transcript && (
                          <div className="p-3 bg-slate-100 rounded-lg">
                            <p className="text-xs font-semibold text-slate-500 mb-1">Full Transcript</p>
                            <p className="text-sm text-slate-600">{recording.transcript}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </DataCard>

          {/* Stats */}
          {jobRecordings.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <SummaryCard
                title="Total Reviews"
                value={jobRecordings.length}
                subtitle="Recordings analyzed"
                icon={FileAudio}
                variant="default"
              />
              <SummaryCard
                title="Avg Score"
                value={`${(jobRecordings.reduce((sum, r) => sum + (r.score || 0), 0) / jobRecordings.length).toFixed(1)}/10`}
                subtitle="Team average"
                icon={Star}
                variant="primary"
              />
              <SummaryCard
                title="Top Performer"
                value={jobRecordings.sort((a, b) => (b.score || 0) - (a.score || 0))[0]?.driver || '-'}
                subtitle={`Score: ${jobRecordings.sort((a, b) => (b.score || 0) - (a.score || 0))[0]?.score || '-'}/10`}
                icon={Trophy}
                variant="success"
              />
              <SummaryCard
                title="Jobs Reviewed"
                value={jobRecordings.reduce((sum, r) => sum + (r.total_jobs || 0), 0)}
                subtitle="Total jobs covered"
                icon={CheckCircle}
                variant="default"
              />
            </div>
          )}
        </TabsContent>

        {/* Scenarios Tab */}
        <TabsContent value="scenarios" className="space-y-4">
          <ActionBar>
            <ActionBarGroup>
              <Filter className="w-4 h-4 text-slate-400" />
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-36 h-8 text-sm">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {CATEGORIES.map(cat => (
                    <SelectItem key={cat} value={cat} className="capitalize">{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </ActionBarGroup>
          </ActionBar>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-48 bg-slate-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : filteredScenarios.length === 0 ? (
            <DataCard>
              <EmptyState
                icon={BookOpen}
                title="No scenarios yet"
                description="Create your first scenario to start training your team on sales, service, and safety skills."
                action={{
                  label: 'Create Scenario',
                  onClick: () => setShowCreateDialog(true),
                }}
              />
            </DataCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredScenarios.map(scenario => (
                <div
                  key={scenario.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-md hover:border-slate-300 transition-all"
                >
                  <div className="flex items-start justify-between mb-3">
                    <Badge variant="outline" className="capitalize text-xs">
                      {scenario.category}
                    </Badge>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3 h-3 ${i < scenario.difficulty ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-2">{scenario.title}</h3>
                  <p className="text-sm text-slate-500 mb-4 line-clamp-2">
                    {scenario.description || scenario.content?.prompt?.slice(0, 100) || 'No description'}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      {scenario.est_minutes ? `~${scenario.est_minutes} min` : ''}
                    </span>
                    <Button
                      size="sm"
                      onClick={() => handleRunScenario(scenario)}
                      className="bg-emerald-600 hover:bg-emerald-700"
                    >
                      <Play className="w-3 h-3 mr-1" />
                      Run
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Leaderboard Tab */}
        <TabsContent value="leaderboard" className="space-y-4">
          <ActionBar>
            <ActionBarGroup>
              <Calendar className="w-4 h-4 text-slate-400" />
              <Input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                className="h-8 text-sm w-36"
              />
              <span className="text-xs text-slate-400">to</span>
              <Input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                className="h-8 text-sm w-36"
              />
            </ActionBarGroup>
          </ActionBar>

          <DataCard title={isCrew ? "Your Performance" : "Team Leaderboard"} subtitle={isCrew ? "Your scenario scores" : "Ranked by average score"} noPadding>
            {displayLeaderboard.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                {isCrew ? "You haven't completed any scenarios yet. Run some scenarios to track your progress!" : "No scenario runs in this period yet. Run some scenarios to see the leaderboard!"}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {displayLeaderboard.map((entry, index) => (
                  <div key={entry.userId} className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50/50">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      index === 0 ? 'bg-amber-100 text-amber-700' :
                      index === 1 ? 'bg-slate-200 text-slate-700' :
                      index === 2 ? 'bg-orange-100 text-orange-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{entry.name}</p>
                      <p className="text-xs text-slate-500">{entry.role || 'Team Member'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-slate-900">{entry.avgScore.toFixed(1)}/10</p>
                      <p className="text-xs text-slate-500">{entry.attempts} runs</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DataCard>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-4">
          <DataCard title={isCrew ? "Your Run History" : "Recent Runs"} subtitle={isCrew ? "Your completed scenarios" : "Latest scenario completions"} noPadding>
            {displayRecentRuns.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                {isCrew ? "You haven't completed any scenarios yet." : "No scenario runs recorded yet."}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {displayRecentRuns.slice(0, 20).map(run => (
                  <div key={run.id} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50/50">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {(run.scenarios as any)?.title || 'Scenario'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {(run.users as any)?.full_name || 'User'} • {(run.scenarios as any)?.category || 'unknown'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-slate-900">
                        {run.score !== null ? `${run.score}/10` : '-'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {run.completed_at ? format(new Date(run.completed_at), 'MMM d, h:mm a') : '-'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DataCard>
        </TabsContent>
      </Tabs>

      {/* Run Scenario Dialog */}
      <Dialog open={showRunDialog} onOpenChange={setShowRunDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Run Scenario</DialogTitle>
          </DialogHeader>
          {selectedScenario && (
            <div className="space-y-4 mt-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline" className="capitalize text-xs">
                    {selectedScenario.category}
                  </Badge>
                  <span className="text-xs text-slate-500">
                    Difficulty: {DIFFICULTY_LABELS[selectedScenario.difficulty - 1]}
                  </span>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">{selectedScenario.title}</h3>
                {selectedScenario.content?.prompt && (
                  <div className="mt-3 p-3 bg-white rounded border border-slate-200">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Scenario Prompt</p>
                    <p className="text-sm text-slate-700">{selectedScenario.content.prompt}</p>
                  </div>
                )}
              </div>

              <div>
                <Label className="text-xs text-slate-500">Score (1-10)</Label>
                <div className="flex items-center gap-2 mt-2">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(score => (
                    <button
                      key={score}
                      onClick={() => setRunScore(score)}
                      className={`w-8 h-8 rounded-full text-sm font-medium transition-all ${
                        runScore === score
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {score}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-xs text-slate-500">Notes (optional)</Label>
                <Textarea
                  value={runNotes}
                  onChange={(e) => setRunNotes(e.target.value)}
                  placeholder="Any observations or feedback..."
                  className="mt-1"
                  rows={2}
                />
              </div>

              {selectedScenario.content?.ideal_response && (
                <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                  <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide mb-1">
                    <CheckCircle className="w-3 h-3 inline mr-1" />
                    Ideal Response
                  </p>
                  <p className="text-sm text-emerald-800">{selectedScenario.content.ideal_response}</p>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <Button variant="outline" onClick={() => setShowRunDialog(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleSubmitRun} 
                  disabled={submittingRun}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  {submittingRun ? 'Submitting...' : 'Submit Run'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
