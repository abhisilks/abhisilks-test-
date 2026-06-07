// useAppUpdate.js — Section A7: check for app updates once per day
import { useEffect, useState } from 'react';
import api from '../api/axios';

const CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000; // once per day
const LAST_CHECK_KEY    = 'abhisilks_update_checked';
const APP_VERSION       = import.meta.env.VITE_APP_VERSION || '1.0.0';

export function useAppUpdate() {
  const [updateInfo, setUpdateInfo] = useState(null);

  useEffect(() => {
    const lastCheck = parseInt(localStorage.getItem(LAST_CHECK_KEY) || '0');
    if (Date.now() - lastCheck < CHECK_INTERVAL_MS) return;

    api.get('/api/app/version')
      .then(({ data }) => {
        localStorage.setItem(LAST_CHECK_KEY, Date.now().toString());
        if (data.latestVersion && data.latestVersion !== APP_VERSION) {
          setUpdateInfo({
            latestVersion: data.latestVersion,
            forceUpdate:   data.forceUpdate,
            updateUrl:     data.updateUrl,
            releaseNotes:  data.releaseNotes,
          });
        }
      })
      .catch(() => {});
  }, []);

  return updateInfo;
}
