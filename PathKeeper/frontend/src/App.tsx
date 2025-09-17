import React, { useState, useEffect } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TablePagination,
  Box,
  Stack,
  Button,
  Divider,
  CircularProgress,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Checkbox,
  Drawer,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { keyframes } from '@emotion/react';
import { LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { API } from './api';

interface Student {
  student_id: number;
  name: string;
  attendance_percentage: number;
  avg_test_score: number;
  assignments_submitted: number;
  total_assignments: number;
  fees_paid: number;
  risk_level: string;
  risk_color?: string;
  risk_reasons?: string[];
  attendance_history?: number[];
  score_history?: number[];
}

interface StudentsApiResponse {
  data: Student[];
  total: number;
  page: number;
  page_size: number;
}

const MIN_SPLASH_MS = 900;

const App: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(50);
  // Thresholds used for backend defaults (no UI controls in prototype)
  const attHigh = 70;
  const scoreHigh = 50;
  const attMed = 80;
  const scoreMed = 60;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [minTimePassed, setMinTimePassed] = useState(false);
  const showSplash = loading || !minTimePassed;

  // Filters and sorting
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');
  const [attendanceMin] = useState<number>(0);
  const [minAssignRatio] = useState<number>(0);
  const [feesPaidOnly] = useState(false);

  const [orderBy, setOrderBy] = useState<'attendance' | 'score' | 'assignments'>('attendance');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');

  // ML UI state
  const [training, setTraining] = useState(false);
  const [trainInfo, setTrainInfo] = useState<{ accuracy?: number; macro_f1?: number; version?: number; classes?: string[]; cm?: number[][]; perClass?: Record<string, { precision: number; recall: number; f1: number }>; } | null>(null);
  const [metricsOpen, setMetricsOpen] = useState(false);
  const [predMap, setPredMap] = useState<Record<number, { probabilities: Record<string, number>; predicted: string; version: number }>>({});

  useEffect(() => {
    const timer = setTimeout(() => setMinTimePassed(true), MIN_SPLASH_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        setLoading(true);
        const url = `${API.students}?page=${page}&page_size=${pageSize}&att_high=${attHigh}&score_high=${scoreHigh}&att_med=${attMed}&score_med=${scoreMed}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Status: ${res.status}`);
        const json = await res.json();
        if (Array.isArray(json)) {
          setStudents(json as Student[]);
          setTotalCount(json.length);
        } else {
          const typed = json as StudentsApiResponse;
          setStudents(typed.data || []);
          setTotalCount(typed.total || (typed.data ? typed.data.length : 0));
        }
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, [page, pageSize, attHigh, scoreHigh, attMed, scoreMed]);

  // Animated pulse ring
  const ping = keyframes`
    0% { transform: scale(1); opacity: .7; }
    70% { transform: scale(2.2); opacity: 0; }
    100% { transform: scale(2.2); opacity: 0; }
  `;

  const RiskIndicator = ({ level }: { level: string }) => {
    const lower = (level || '').toLowerCase();
    const isHigh = lower.includes('high');
    const isMed = lower.includes('medium') || lower.includes('mid');
    const isLow = lower.includes('low');
    const color = isHigh
      ? 'error.main'
      : isMed
      ? 'warning.main'
      : isLow
      ? 'success.main'
      : 'grey.500';
    const label = isHigh ? 'High' : isMed ? 'Medium' : isLow ? 'Low' : level;
    const duration = isHigh ? '1.1s' : isMed ? '1.6s' : isLow ? '2.2s' : '1.6s';

    return (
      <Stack direction="row" spacing={1} alignItems="center" justifyContent="center">
        <Box sx={{ position: 'relative', width: 12, height: 12, color }} aria-label={`Risk ${label}`}>
          <Box sx={{ position: 'absolute', inset: 0, borderRadius: '50%', bgcolor: 'currentColor' }} />
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              border: '2px solid currentColor',
              animation: `${ping} ${duration} ease-out infinite`,
            }}
          />
        </Box>
        <Typography variant="caption" sx={{ fontWeight: 700, color }}>{label} Risk</Typography>
      </Stack>
    );
  };

  const CheckIcon = (
    <Box component="span" sx={{ color: 'success.main', fontSize: 18, fontWeight: 700 }}>✓</Box>
  );
  const CrossIcon = (
    <Box component="span" sx={{ color: 'error.main', fontSize: 18, fontWeight: 700 }}>✗</Box>
  );

  const trainModel = async () => {
    try {
      setTraining(true);
      const res = await fetch(API.train, { method: 'POST' });
      if (!res.ok) throw new Error(`Train failed (${res.status})`);
      const json = await res.json();
      const accuracy = json.overall?.accuracy ?? json.metrics?.accuracy;
      const macro_f1 = json.overall?.macro_f1 ?? json.metrics?.f1;
      setTrainInfo({
        accuracy,
        macro_f1,
        version: json.version,
        classes: json.classes,
        cm: json.confusion_matrix,
        perClass: json.per_class,
      });
      setMetricsOpen(true);
    } catch (e) {
      alert('Training error');
    } finally {
      setTraining(false);
    }
  };

  const predictSelected = async () => {
    const s = students.find((x) => x.student_id === selectedId);
    if (!s) return alert('Select a student first');
    try {
      const body = {
        students: [{
          attendance_percentage: s.attendance_percentage,
          avg_test_score: s.avg_test_score,
          assignments_submitted: s.assignments_submitted,
          total_assignments: s.total_assignments,
          fees_paid: s.fees_paid,
        }]
      };
      const res = await fetch(API.predict, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) throw new Error('Predict failed');
      const json = await res.json();
      const r = (json.results && json.results[0]) || null;
      if (r) {
        setPredMap((prev) => ({
          ...prev,
          [s.student_id]: {
            probabilities: r.probabilities || {},
            predicted: r.predicted_risk,
            version: json.version || 0,
          }
        }));
      }
    } catch (e) {
      alert('Prediction error');
    }
  };

  // Derived data
  const normalizedSearch = search.trim().toLowerCase();
  const filtered = students.filter((s) => {
    const matchesSearch = normalizedSearch
      ? `${s.student_id}`.includes(normalizedSearch) || s.name.toLowerCase().includes(normalizedSearch)
      : true;
    const matchesRisk =
      riskFilter === 'All' ? true : s.risk_level.toLowerCase().includes(riskFilter.toLowerCase());
    return matchesSearch && matchesRisk;
  });

  const sorted = [...filtered].sort((a, b) => {
    const dir = order === 'asc' ? 1 : -1;
    if (orderBy === 'attendance') return (a.attendance_percentage - b.attendance_percentage) * dir;
    if (orderBy === 'score') return (a.avg_test_score - b.avg_test_score) * dir;
    const aRatio = a.assignments_submitted / Math.max(1, a.total_assignments);
    const bRatio = b.assignments_submitted / Math.max(1, b.total_assignments);
    return (aRatio - bRatio) * dir;
  });

  const cohort = sorted.reduce(
    (acc, s) => {
      const k = s.risk_level.includes('High') ? 'high' : s.risk_level.includes('Medium') ? 'med' : 'low';
      acc[k] += 1;
      return acc;
    },
    { high: 0, med: 0, low: 0 }
  );

  // Reusable logo with fallback to vite.svg if custom logo not present
  const LogoImg = ({ size = 40 }: { size?: number }) => {
    const [src, setSrc] = useState('/pathkeepers-logo.png');
    return (
      <Box
        component="img"
        src={src}
        alt="PathKeepers logo"
        onError={() => setSrc('/vite.svg')}
        sx={{ width: size, height: size, objectFit: 'contain' }}
      />
    );
  };

  // Simple inline sparkline component
  const Sparkline = ({ title, data, color }: { title: string; data: number[]; color: string }) => {
    if (!data || data.length === 0) return null;
    const chartData = data.map((v, i) => ({ i, v }));
    return (
      <Box>
        <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>{title}</Typography>
        <Box sx={{ width: 200, height: 60 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 6, bottom: 0, left: 0 }}>
              <XAxis dataKey="i" hide />
              <YAxis hide domain={[0, 100]} />
              <Tooltip formatter={(value: number) => `${value}%`} labelFormatter={(l) => `Week ${l}`} />
              <Line type="monotone" dataKey="v" stroke={color} dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Box>
      </Box>
    );
  };

  // Row appear animation for table rows
  const fadeSlideIn = keyframes`
    0% { opacity: 0; transform: translateY(6px); }
    100% { opacity: 1; transform: none; }
  `;

  return (
    <>
      {trainInfo && (
        <Dialog open={metricsOpen} onClose={() => setMetricsOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle>Model Metrics (v{trainInfo.version ?? '?'})</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 0.5 }}>
              <Typography variant="body2">
                Accuracy: {trainInfo.accuracy?.toFixed(3) ?? '-'} | Macro F1: {trainInfo.macro_f1?.toFixed(3) ?? '-'}
              </Typography>
              {Array.isArray(trainInfo.classes) && Array.isArray(trainInfo.cm) && trainInfo.classes.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>Confusion Matrix</Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${(trainInfo.classes?.length || 0) + 1}, auto)`, gap: 1 }}>
                    <Box />
                    {trainInfo.classes!.map((c: string) => (
                      <Box key={`head-${c}`} sx={{ px: 1 }}><Typography variant="caption">Pred {c}</Typography></Box>
                    ))}
                    {(trainInfo.cm || []).map((row: number[], i: number) => (
                      <React.Fragment key={`row-${i}`}>
                        <Box sx={{ px: 1 }}><Typography variant="caption">True {trainInfo.classes?.[i]}</Typography></Box>
                        {row.map((val: number, j: number) => (
                          <Box key={`cell-${i}-${j}`} sx={{ px: 1, py: 0.5, bgcolor: 'grey.100', borderRadius: 1 }}>
                            <Typography variant="caption">{val}</Typography>
                          </Box>
                        ))}
                      </React.Fragment>
                    ))}
                  </Box>
                </Box>
              )}
              {trainInfo.perClass && trainInfo.classes && (
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>Per-class</Typography>
                  <Stack spacing={0.5}>
                    {trainInfo.classes.map((c: string) => (
                      <Typography key={`pc-${c}`} variant="caption">
                        {c}: P {trainInfo.perClass?.[c]?.precision?.toFixed(3) ?? '-'} | R {trainInfo.perClass?.[c]?.recall?.toFixed(3) ?? '-'} | F1 {trainInfo.perClass?.[c]?.f1?.toFixed(3) ?? '-'}
                      </Typography>
                    ))}
                  </Stack>
                </Box>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setMetricsOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      )}

  <Box sx={{ minHeight: '100vh', bgcolor: (t) => t.palette.background.default }}>
        {/* Header */}
  <AppBar position="static" color="transparent" enableColorOnDark sx={{ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', backgroundColor: (t)=> t.palette.mode === 'dark' ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.6)', boxShadow: 'none', borderBottom: (t)=> `1px solid ${t.palette.divider}` }}>
          <Toolbar sx={{ py: 0.5 }}>
            <Stack direction="row" spacing={1.75} alignItems="center">
              <LogoImg size={48} />
              <Typography variant="h6" component="div" sx={{ fontWeight: 700 }}>
                PathKeepers
              </Typography>
            </Stack>
          </Toolbar>
        </AppBar>

        {/* Main Content */}
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Paper elevation={3} sx={{ overflow: 'hidden', borderRadius: 2, bgcolor: (t)=> t.palette.background.paper }}>
            <Box sx={{ px: 3, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Student Risk Overview
              </Typography>
            </Box>

            {/* Controls */}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ p: 2 }} alignItems={{ sm: 'center' }}>
              <TextField
                label="Search by name or ID"
                size="small"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ minWidth: 220 }}
              />
              <FormControl size="small" sx={{ minWidth: 160 }}>
                <InputLabel>Risk</InputLabel>
                <Select label="Risk" value={riskFilter} onChange={(e) => setRiskFilter(e.target.value as any)}>
                  <MenuItem value="All">All</MenuItem>
                  <MenuItem value="High">High</MenuItem>
                  <MenuItem value="Medium">Medium</MenuItem>
                  <MenuItem value="Low">Low</MenuItem>
                </Select>
              </FormControl>
            </Stack>

            {/* Cohort overview */}
            <Stack direction="row" spacing={1} sx={{ px: 2, pb: 1 }}>
              <Chip color="error" label={`High: ${cohort.high}`} />
              <Chip color="warning" label={`Medium: ${cohort.med}`} />
              <Chip color="success" label={`Low: ${cohort.low}`} />
            </Stack>

            {/* Error state */}
            {error && (
              <Box sx={{ p: 3 }}>
                <Typography color="error">Error: {error}</Typography>
              </Box>
            )}

            {!error && (
              <TableContainer>
                <Table size="small" aria-label="student risk table">
                  <TableHead>
                    <TableRow sx={{ bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)') }}>
                      <TableCell>Student ID</TableCell>
                      <TableCell>Name</TableCell>
                      <TableCell align="center" sortDirection={orderBy === 'attendance' ? order : (false as any)}>
                        <TableSortLabel active={orderBy === 'attendance'} direction={orderBy === 'attendance' ? order : 'asc'} onClick={() => { setOrderBy('attendance'); setOrder((o) => (o === 'asc' ? 'desc' : 'asc')); }}>
                          Attendance (%)
                        </TableSortLabel>
                      </TableCell>
                      <TableCell align="center" sortDirection={orderBy === 'score' ? order : (false as any)}>
                        <TableSortLabel active={orderBy === 'score'} direction={orderBy === 'score' ? order : 'asc'} onClick={() => { setOrderBy('score'); setOrder((o) => (o === 'asc' ? 'desc' : 'asc')); }}>
                          Avg. Score (%)
                        </TableSortLabel>
                      </TableCell>
                      <TableCell align="center" sortDirection={orderBy === 'assignments' ? order : (false as any)}>
                        <TableSortLabel active={orderBy === 'assignments'} direction={orderBy === 'assignments' ? order : 'asc'} onClick={() => { setOrderBy('assignments'); setOrder((o) => (o === 'asc' ? 'desc' : 'asc')); }}>
                          Assignments
                        </TableSortLabel>
                      </TableCell>
                      <TableCell align="center">Fees Paid</TableCell>
                      <TableCell align="center">Risk Level</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {sorted.map((s, idx) => (
                      <TableRow
                        key={s.student_id}
                        hover
                        selected={selectedId === s.student_id}
                        sx={{ cursor: 'pointer', animation: `${fadeSlideIn} 300ms ease forwards`, opacity: 0, animationDelay: `${Math.min(idx, 10) * 40}ms` }}
                      >
                        <TableCell onClick={() => setSelectedId(s.student_id)}>{s.student_id}</TableCell>
                        <TableCell onClick={() => setSelectedId(s.student_id)} sx={{ fontWeight: 600 }}>{s.name}</TableCell>
                        <TableCell onClick={() => setSelectedId(s.student_id)} align="center">{s.attendance_percentage}</TableCell>
                        <TableCell onClick={() => setSelectedId(s.student_id)} align="center">
                          {s.avg_test_score > 0 ? (
                            s.avg_test_score
                          ) : (
                            <Box component="span" sx={{ color: 'error.main', fontWeight: 700 }}>✗</Box>
                          )}
                        </TableCell>
                        <TableCell onClick={() => setSelectedId(s.student_id)} align="center">
                          {s.assignments_submitted}/{s.total_assignments}
                        </TableCell>
                        <TableCell onClick={() => setSelectedId(s.student_id)} align="center">{s.fees_paid ? CheckIcon : CrossIcon}</TableCell>
                        <TableCell onClick={() => setSelectedId(s.student_id)} align="center">
                          <Stack spacing={0.5} alignItems="center">
                            <RiskIndicator level={s.risk_level} />
                            {predMap[s.student_id] && (
                              <ProbabilityInline probs={predMap[s.student_id].probabilities} />
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {/* Pagination */}
            <Box sx={{ px: 2, py: 1 }}>
              <TablePagination
                component="div"
                count={totalCount}
                page={page - 1}
                onPageChange={(_, newPage) => setPage(newPage + 1)}
                rowsPerPage={pageSize}
                onRowsPerPageChange={(e) => { setPageSize(parseInt(e.target.value, 10)); setPage(1); }}
                rowsPerPageOptions={[10, 25, 50, 100]}
                labelRowsPerPage="Rows"
                showFirstButton
                showLastButton
              />
            </Box>

            <Divider />
            {/* Actions */}
            <Box sx={{ p: 2, bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)') }}>
              <Paper variant="outlined" sx={{ p: 2, display: 'inline-block' }}>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Button variant="contained" color="secondary" onClick={trainModel} disabled={training}>
                    {training ? 'Training…' : 'Train Model'}
                  </Button>
                  {trainInfo && (
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip
                        color="default"
                        variant="outlined"
                        label={`Model v${trainInfo.version ?? '?'} acc ${trainInfo.accuracy?.toFixed(2) ?? '-'} F1 ${trainInfo.macro_f1?.toFixed(2) ?? '-'}`}
                        size="small"
                      />
                      <Button size="small" variant="outlined" onClick={() => setMetricsOpen(true)}>Metrics</Button>
                    </Stack>
                  )}
                </Stack>
              </Paper>
            </Box>
          </Paper>

          {/* Profile Drawer */}
          <Drawer anchor="right" open={!!selectedId} onClose={() => setSelectedId(null)}>
            <Box sx={{ width: { xs: 320, sm: 420 }, p: 2 }} role="presentation">
              {(() => {
                const s = students.find((x) => x.student_id === selectedId);
                if (!s) return null;
                const pred = predMap[s.student_id];
                return (
                  <Stack spacing={2}>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <LogoImg size={32} />
                      <Typography variant="h6" sx={{ fontWeight: 800 }}>Student #{s.student_id}</Typography>
                    </Stack>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{s.name}</Typography>
                    <Stack direction="row" spacing={1}>
                      <Chip color="primary" label={`Attendance: ${s.attendance_percentage}%`} />
                      <Chip color="primary" label={`Avg Score: ${s.avg_test_score}%`} />
                      <Chip color={s.fees_paid ? 'success' : 'error'} label={s.fees_paid ? 'Fees Paid' : 'Fees Pending'} />
                    </Stack>
                    <Box>
                      <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Risk</Typography>
                      <RiskIndicator level={s.risk_level} />
                    </Box>
                    <Box>
                      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.5 }}>
                        <Typography variant="subtitle2">ML Prediction</Typography>
                        <Button size="small" variant="outlined" onClick={predictSelected}>Predict</Button>
                      </Stack>
                      {pred ? (
                        <ProbabilityBars probs={pred.probabilities} />
                      ) : (
                        <Typography variant="caption" color="text.secondary">No prediction yet</Typography>
                      )}
                    </Box>
                    <Box>
                      <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Reasons</Typography>
                      <Stack spacing={0.5}>
                        {(s.risk_reasons || []).map((r, i) => (
                          <Typography key={i} variant="body2">• {r}</Typography>
                        ))}
                        {(!s.risk_reasons || s.risk_reasons.length === 0) && (
                          <Typography variant="body2" color="text.secondary">No specific reasons listed</Typography>
                        )}
                      </Stack>
                    </Box>
                    <Box>
                      <Typography variant="subtitle2" sx={{ mb: 1 }}>Last 8 weeks</Typography>
                      <Stack spacing={2}>
                        <Sparkline title="Attendance" color="#2563eb" data={s.attendance_history || []} />
                        <Sparkline title="Avg Score" color="#22c55e" data={s.score_history || []} />
                      </Stack>
                    </Box>
                    <Divider />
                    <Stack direction="row" spacing={1}>
                      <Button variant="outlined" color="secondary" onClick={() => alert('Intervention assigned (demo)')}>Assign intervention</Button>
                    </Stack>
                  </Stack>
                );
              })()}
            </Box>
          </Drawer>
        </Container>
      </Box>
    </>
  );
};

const ProbabilityBars = ({ probs }: { probs: Record<string, number> }) => {
  const order = ['High Risk', 'Medium Risk', 'Low Risk'];
  return (
    <Stack spacing={0.5}>
      {order.map((label) => {
        const p = Math.max(0, Math.min(1, probs?.[label] ?? 0));
        const color = label.includes('High') ? '#ef4444' : label.includes('Medium') ? '#f59e0b' : '#22c55e';
        return (
          <Box key={label}>
            <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.25 }}>
              <Typography variant="caption" sx={{ fontWeight: 600 }}>{label}</Typography>
              <Typography variant="caption">{Math.round(p * 100)}%</Typography>
            </Stack>
            <Box sx={{ height: 8, bgcolor: 'divider', borderRadius: 9999 }}>
              <Box sx={{ width: `${p * 100}%`, height: '100%', bgcolor: color, borderRadius: 9999 }} />
            </Box>
          </Box>
        );
      })}
    </Stack>
  );
};

const ProbabilityInline = ({ probs }: { probs: Record<string, number> }) => {
  const order = ['High Risk', 'Medium Risk', 'Low Risk'];
  const total = order.reduce((acc, k) => acc + (probs?.[k] ?? 0), 0) || 1;
  const colors = ['#ef4444', '#f59e0b', '#22c55e'];
  return (
    <Box sx={{ width: 140, height: 6, bgcolor: 'divider', borderRadius: 9999, overflow: 'hidden' }}>
      {order.map((label, idx) => {
        const p = (probs?.[label] ?? 0) / total;
        return <Box key={label} sx={{ display: 'inline-block', width: `${p * 100}%`, height: '100%', bgcolor: colors[idx] }} />;
      })}
    </Box>
  );
};

export default App;
