import { useEffect, useState } from 'react';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { react2angular } from 'react2angular';
import { Loader } from '../base/loader';
import { IApplication } from '../../models/application';
import { ClosurePeriod } from '../../models/setting';
import SettingAPI from '../../api/setting';

declare const Application: IApplication;

interface ClosurePeriodsListProps {
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

const blankPeriod = (): ClosurePeriod => ({ start_date: '', end_date: '', reason: '' });

/**
 * Admin page that lets operators manage facility-wide closure date ranges.
 * The list is persisted as a JSON-encoded value in Setting('closure_periods').
 */
const ClosurePeriodsList: React.FC<ClosurePeriodsListProps> = ({ onSuccess, onError }) => {
  const { t } = useTranslation('admin');
  const [periods, setPeriods] = useState<ClosurePeriod[] | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const setting = await SettingAPI.get('closure_periods');
      const value = setting?.value || '';
      setPeriods(value ? JSON.parse(value) : []);
    } catch (e) {
      onError(t('app.admin.closures.load_failed'));
      setPeriods([]);
    }
  };

  const update = (i: number, field: keyof ClosurePeriod, val: string) => {
    setPeriods(prev => prev.map((p, idx) => (idx === i ? { ...p, [field]: val } : p)));
  };

  const add = () => setPeriods(prev => [...(prev || []), blankPeriod()]);

  const remove = (i: number) => setPeriods(prev => prev.filter((_, idx) => idx !== i));

  const validate = (list: ClosurePeriod[]): string | null => {
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p.start_date || !p.end_date) {
        return t('app.admin.closures.dates_required', { ROW: i + 1 });
      }
      if (p.end_date < p.start_date) {
        return t('app.admin.closures.end_before_start', { ROW: i + 1 });
      }
    }
    return null;
  };

  const save = async () => {
    if (!periods) return;
    const err = validate(periods);
    if (err) {
      onError(err);
      return;
    }
    setSaving(true);
    try {
      await SettingAPI.update('closure_periods', JSON.stringify(periods));
      onSuccess(t('app.admin.closures.saved'));
    } catch (e) {
      onError(t('app.admin.closures.save_failed'));
    } finally {
      setSaving(false);
    }
  };

  if (periods === null) return null;

  return (
    <div className="closure-periods-list">
      <p className="help-block">{t('app.admin.closures.intro')}</p>

      <table className="table">
        <thead>
          <tr>
            <th>{t('app.admin.closures.start')}</th>
            <th>{t('app.admin.closures.end')}</th>
            <th>{t('app.admin.closures.reason')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {periods.length === 0 && (
            <tr>
              <td colSpan={4}><em>{t('app.admin.closures.none')}</em></td>
            </tr>
          )}
          {periods.map((p, i) => (
            <tr key={i}>
              <td>
                <input
                  type="date"
                  className="form-control"
                  value={p.start_date}
                  onChange={e => update(i, 'start_date', e.target.value)}
                  aria-label={t('app.admin.closures.start')}
                />
              </td>
              <td>
                <input
                  type="date"
                  className="form-control"
                  value={p.end_date}
                  min={p.start_date || undefined}
                  onChange={e => update(i, 'end_date', e.target.value)}
                  aria-label={t('app.admin.closures.end')}
                />
              </td>
              <td>
                <input
                  type="text"
                  className="form-control"
                  value={p.reason}
                  maxLength={120}
                  placeholder={t('app.admin.closures.reason_placeholder')}
                  onChange={e => update(i, 'reason', e.target.value)}
                  aria-label={t('app.admin.closures.reason')}
                />
              </td>
              <td>
                <button
                  type="button"
                  className="btn btn-link"
                  onClick={() => remove(i)}
                  aria-label={t('app.admin.closures.remove')}>
                  <i className="fa fa-trash" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="m-t">
        <button type="button" className="btn btn-default m-r" onClick={add}>
          <i className="fa fa-plus" /> {t('app.admin.closures.add')}
        </button>
        <button type="button" className="btn btn-warning" onClick={save} disabled={saving}>
          {t('app.admin.closures.save')}
        </button>
      </div>
    </div>
  );
};

const ClosurePeriodsListWrapper: React.FC<ClosurePeriodsListProps> = ({ onSuccess, onError }) => {
  return (
    <Loader>
      <ClosurePeriodsList onSuccess={onSuccess} onError={onError} />
    </Loader>
  );
};

Application.Components.component(
  'closurePeriodsList',
  react2angular(ClosurePeriodsListWrapper, ['onSuccess', 'onError'])
);
