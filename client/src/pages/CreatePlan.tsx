import { useState, FormEvent, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

interface Template {
  id: number;
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  distance: 'full' | 'half';
  weeks: number;
  description: string;
  creator_name?: string;
}

const levelLabels: Record<string, string> = { beginner: '入门', intermediate: '中级', advanced: '进阶' };
const distanceLabels: Record<string, string> = { half: '半马', full: '全马' };

function getDefaultTime(event: 'full' | 'half', level: 'beginner' | 'intermediate' | 'advanced'): number {
  const timeMap: Record<string, Record<string, number>> = {
    half: { beginner: 120, intermediate: 105, advanced: 90 },
    full: { beginner: 270, intermediate: 240, advanced: 210 },
  };
  return timeMap[event]?.[level] ?? (event === 'half' ? 120 : 240);
}

export default function CreatePlan() {
  const navigate = useNavigate();
  const [targetEvent, setTargetEvent] = useState<'full' | 'half'>('half');
  const [targetTime, setTargetTime] = useState(120);
  const [currentLevel, setCurrentLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [trainingDays, setTrainingDays] = useState(4);
  const [totalWeeks, setTotalWeeks] = useState(12);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(true);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);

  useEffect(() => {
    loadTemplates();
  }, []);

  async function loadTemplates() {
    try {
      const data = await api.getPlanTemplates();
      setTemplates(data);
    } catch (err) {
      console.error(err);
    } finally {
      setTemplatesLoading(false);
    }
  }

  function handleSelectTemplate(template: Template) {
    setSelectedTemplateId(template.id);
    setTargetEvent(template.distance);
    setCurrentLevel(template.level);
    setTotalWeeks(template.weeks);
    const defaultTime = getDefaultTime(template.distance, template.level);
    setTargetTime(defaultTime);
  }

  function handleTargetEventChange(event: 'full' | 'half') {
    setTargetEvent(event);
    setTargetTime(getDefaultTime(event, currentLevel));
    setSelectedTemplateId(null);
  }

  function handleLevelChange(level: 'beginner' | 'intermediate' | 'advanced') {
    setCurrentLevel(level);
    setTargetTime(getDefaultTime(targetEvent, level));
    setSelectedTemplateId(null);
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.createPlan({
        target_event: targetEvent,
        target_time: targetTime,
        current_level: currentLevel,
        training_days: trainingDays,
        total_weeks: totalWeeks,
        template_id: selectedTemplateId ?? undefined,
      });
      navigate('/calendar');
    } catch (err: any) {
      setError(err.message || '创建计划失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <h1 className="page-title">创建训练计划</h1>

      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600 }}>选择训练模板</h3>
          <span style={{ fontSize: 12, color: 'var(--gray-500)' }}>可快速选用预设方案</span>
        </div>

        {templatesLoading ? (
          <div className="empty-state"><p>加载中...</p></div>
        ) : templates.length === 0 ? (
          <div className="empty-state" style={{ padding: 20 }}>
            <p style={{ margin: 0 }}>暂无训练模板，可手动填写参数</p>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: 12,
          }}>
            {templates.map(t => (
              <div
                key={t.id}
                onClick={() => handleSelectTemplate(t)}
                style={{
                  padding: 14,
                  border: `2px solid ${selectedTemplateId === t.id ? 'var(--primary)' : 'var(--gray-200)'}`,
                  borderRadius: 8,
                  cursor: 'pointer',
                  background: selectedTemplateId === t.id ? 'var(--primary-light)' : 'white',
                  transition: 'all 0.15s',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{t.name}</div>
                </div>
                <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
                  <span className="badge badge-primary" style={{ fontSize: 11 }}>{levelLabels[t.level]}</span>
                  <span className="badge badge-warning" style={{ fontSize: 11 }}>{distanceLabels[t.distance]}</span>
                </div>
                <p style={{ color: 'var(--gray-600)', fontSize: 12, marginBottom: 8, lineHeight: 1.4 }}>
                  {t.description || '暂无说明'}
                </p>
                <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>
                  {t.weeks} 周
                </span>
              </div>
            ))}
          </div>
        )}

        {selectedTemplateId !== null && (
          <div style={{
            marginTop: 12,
            padding: 10,
            background: 'var(--primary-light)',
            borderRadius: 6,
            fontSize: 13,
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <span>已选用模板，参数已自动填充。您也可以在下方手动调整。</span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSelectedTemplateId(null)}
              style={{ fontSize: 12, padding: '4px 10px' }}
            >
              清除选用
            </button>
          </div>
        )}
      </div>

      <div className="card">
        {error && <div className="error-msg">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>目标赛事</label>
            <div style={{ display: 'flex', gap: 12 }}>
              {[
                { value: 'half' as const, label: '半程马拉松 (21.0975km)', time: '1:30-2:30' },
                { value: 'full' as const, label: '全程马拉松 (42.195km)', time: '3:00-5:30' },
              ].map(opt => (
                <div
                  key={opt.value}
                  onClick={() => handleTargetEventChange(opt.value)}
                  style={{
                    flex: 1,
                    padding: 16,
                    border: `2px solid ${targetEvent === opt.value ? 'var(--primary)' : 'var(--gray-200)'}`,
                    borderRadius: 8,
                    cursor: 'pointer',
                    background: targetEvent === opt.value ? 'var(--primary-light)' : 'white',
                    transition: 'all 0.15s',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{opt.label}</div>
                  <div style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 4 }}>
                    参考完赛时间：{opt.time}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="input-group">
            <label>目标完赛时间（分钟）</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <input
                type="range"
                min={targetEvent === 'half' ? 60 : 150}
                max={targetEvent === 'half' ? 180 : 360}
                step={5}
                value={targetTime}
                onChange={e => { setTargetTime(Number(e.target.value)); setSelectedTemplateId(null); }}
                style={{ flex: 1 }}
              />
              <span style={{
                minWidth: 80,
                fontWeight: 700,
                fontSize: 18,
                color: 'var(--primary)',
              }}>
                {Math.floor(targetTime / 60)}:{(targetTime % 60).toString().padStart(2, '0')}
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 4 }}>
              目标配速约 {(targetTime / (targetEvent === 'full' ? 42.195 : 21.0975)).toFixed(1)} 分钟/公里
            </div>
          </div>

          <div className="input-group">
            <label>当前水平</label>
            <div style={{ display: 'flex', gap: 12 }}>
              {[
                { value: 'beginner' as const, label: '入门', desc: '刚开始跑步或跑龄不到1年' },
                { value: 'intermediate' as const, label: '中级', desc: '有规律训练，跑过半马' },
                { value: 'advanced' as const, label: '进阶', desc: '系统训练2年以上，追求PB' },
              ].map(opt => (
                <div
                  key={opt.value}
                  onClick={() => handleLevelChange(opt.value)}
                  style={{
                    flex: 1,
                    padding: 14,
                    border: `2px solid ${currentLevel === opt.value ? 'var(--primary)' : 'var(--gray-200)'}`,
                    borderRadius: 8,
                    cursor: 'pointer',
                    background: currentLevel === opt.value ? 'var(--primary-light)' : 'white',
                    textAlign: 'center',
                    transition: 'all 0.15s',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{opt.label}</div>
                  <div style={{ fontSize: 11, color: 'var(--gray-500)', marginTop: 4 }}>{opt.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="input-group">
              <label>每周可训练天数：{trainingDays} 天</label>
              <input
                type="range"
                min={3}
                max={6}
                value={trainingDays}
                onChange={e => { setTrainingDays(Number(e.target.value)); setSelectedTemplateId(null); }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--gray-500)' }}>
                <span>3天</span><span>4天</span><span>5天</span><span>6天</span>
              </div>
            </div>
            <div className="input-group">
              <label>训练总周数：{totalWeeks} 周</label>
              <input
                type="range"
                min={4}
                max={24}
                value={totalWeeks}
                onChange={e => { setTotalWeeks(Number(e.target.value)); setSelectedTemplateId(null); }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--gray-500)' }}>
                <span>4周</span><span>12周</span><span>18周</span><span>24周</span>
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
            {loading ? '生成中...' : '生成训练计划'}
          </button>
        </form>
      </div>
    </div>
  );
}
