// server/services/socialMediaService.js
'use strict';
const path   = require('path');
const { spawn } = require('child_process');
const logger = require('../utils/logger');

const SCRIPTS_DIR = path.join(__dirname, '../scripts/social');

function runSocialScript(scriptName, args, timeoutMs = 120_000) {
  return new Promise(resolve => {
    const scriptPath = path.join(SCRIPTS_DIR, scriptName);
    const proc = spawn('python3', [scriptPath, ...args], { timeout: timeoutMs });
    let stdout = '', stderr = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => {
      try { resolve(JSON.parse(stdout)); }
      catch { resolve({ success: false, error: stderr.slice(0, 300) || 'Script error' }); }
    });
    proc.on('error', err => resolve({ success: false, error: err.message }));
  });
}

async function alertOwner(platform, error) {
  try {
    const AutomatonAlert = require('../models/AutomatonAlert');
    if (AutomatonAlert) {
      await AutomatonAlert.create({
        type:    'social_post_failed',
        message: `${platform} post failed: ${error}`,
        level:   'warning',
      });
    }
  } catch { /* non-critical */ }
}

function isAvailable() {
  return {
    instagram: !!process.env.INSTAGRAM_ACCESS_TOKEN,
    youtube:   !!process.env.YOUTUBE_API_KEY,
    facebook:  !!process.env.FACEBOOK_PAGE_ACCESS_TOKEN,
  };
}

async function postToInstagram(videoPath, caption, hashtags = '') {
  try {
    if (!process.env.INSTAGRAM_ACCESS_TOKEN) return { success: false, error: 'INSTAGRAM_ACCESS_TOKEN not set' };
    const result = await runSocialScript('post_instagram.py', [
      '--video',    videoPath,
      '--caption',  caption,
      '--hashtags', hashtags,
    ]);
    if (!result.success) await alertOwner('Instagram', result.error || 'unknown error');
    return result;
  } catch (err) {
    logger.error(`[Social] Instagram post error: ${err.message}`);
    await alertOwner('Instagram', err.message);
    return { success: false, error: err.message };
  }
}

async function postToYoutube(videoPath, title, description = '', tags = []) {
  try {
    if (!process.env.YOUTUBE_API_KEY) return { success: false, error: 'YOUTUBE_API_KEY not set' };
    const result = await runSocialScript('post_youtube.py', [
      '--video',       videoPath,
      '--title',       title,
      '--description', description,
      '--tags',        Array.isArray(tags) ? tags.join(',') : tags,
    ]);
    if (!result.success) await alertOwner('YouTube', result.error || 'unknown error');
    return result;
  } catch (err) {
    logger.error(`[Social] YouTube post error: ${err.message}`);
    await alertOwner('YouTube', err.message);
    return { success: false, error: err.message };
  }
}

async function postToFacebook(videoPath, caption) {
  try {
    if (!process.env.FACEBOOK_PAGE_ACCESS_TOKEN) return { success: false, error: 'FACEBOOK_PAGE_ACCESS_TOKEN not set' };
    const result = await runSocialScript('post_facebook.py', [
      '--video',   videoPath,
      '--caption', caption,
    ]);
    if (!result.success) await alertOwner('Facebook', result.error || 'unknown error');
    return result;
  } catch (err) {
    logger.error(`[Social] Facebook post error: ${err.message}`);
    await alertOwner('Facebook', err.message);
    return { success: false, error: err.message };
  }
}

async function postToAll(campaign) {
  const platform = campaign.platform || 'all';
  const videoPath = campaign.videoPath || '';
  const caption   = campaign.caption  || campaign.description || '';
  const results   = {};

  if (platform === 'instagram' || platform === 'all') {
    results.instagram = await postToInstagram(videoPath, caption, campaign.hashtags || '');
  }
  if (platform === 'youtube' || platform === 'all') {
    results.youtube = await postToYoutube(videoPath, campaign.title || caption, campaign.description || '', campaign.tags || []);
  }
  if (platform === 'facebook' || platform === 'all') {
    results.facebook = await postToFacebook(videoPath, caption);
  }

  return { results };
}

module.exports = { isAvailable, postToInstagram, postToYoutube, postToFacebook, postToAll };
