/* Video clip uploads in the Ranger station: read the clip, shrink phone .mov files to a web MP4 (H.264, ~720p)
   in the browser with Mediabunny/WebCodecs, grab a poster frame, upload with progress. */
(function(){
'use strict';
const SELF = document.currentScript ? document.currentScript.src : new URL('assets/js/video.js', location.href).href;
const MAX_SECONDS = 90, MAX_BYTES = 50 * 1024 * 1024, SOFT_SECONDS = 60;
const isVideoFile = f => /^video\//.test(f.type) || /\.(mov|mp4|m4v|webm|3gp)$/i.test(f.name);
let mbP;
function mb(){ return mbP || (mbP = import(new URL('../vendor/mediabunny.min.mjs', SELF).href)); }

const fmtMB = b => (b / 1048576).toFixed(b < 10 * 1048576 ? 1 : 0) + ' MB';
const clock = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/* Parse ISO 6709 like "+44.4605-110.8281+2350/" */
function iso6709(s){ const m = /([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)/.exec(String(s || '')); return m ? {lat: +m[1], lng: +m[2]} : null; }

async function inspect(file){
  const MB = await mb();
  const input = new MB.Input({source: new MB.BlobSource(file), formats: MB.ALL_FORMATS});
  const vt = await input.getPrimaryVideoTrack();
  if (!vt) throw new Error('No video found in this file.');
  const at = await input.getPrimaryAudioTrack();
  let duration = 0; try { duration = await input.computeDuration(); } catch(e){}
  let tags = {}; try { tags = await input.getMetadataTags(); } catch(e){}
  const raw = tags.raw || {};
  const locStr = raw['com.apple.quicktime.location.ISO6709'] || raw['©xyz'] || raw['location'];
  const loc = typeof locStr === 'string' ? iso6709(locStr) : null;
  const model = raw['com.apple.quicktime.model'] || raw['©mod'] || '';
  const make = raw['com.apple.quicktime.make'] || '';
  return {MB, input, vt, at, duration, tags, created: tags.creationTime instanceof Date ? tags.creationTime : null, loc, camera: [make, model].filter(Boolean).join(' ').replace(/^(\w+) \1/i, '$1'),
    codec: vt.codec, w: vt.displayWidth, h: vt.displayHeight, canDecode: await vt.canDecode().catch(() => false)};
}

/* shrink/convert to H.264 MP4 at ~720p (short side), faststart so it streams */
async function toWebMp4(info, report){
  const {MB, input, vt} = info;
  const short = Math.min(info.w, info.h), s = Math.min(1, 720 / short);
  const W = Math.round(info.w * s / 2) * 2, H = Math.round(info.h * s / 2) * 2;
  const already = info.codec === 'avc' && s === 1 && file_is_mp4(info) && info.size < 25 * 1048576;
  if (already) return null;
  const output = new MB.Output({format: new MB.Mp4OutputFormat({fastStart: 'in-memory'}), target: new MB.BufferTarget()});
  const bitrate = Math.min(W, H) >= 720 ? 2.8e6 : 1.8e6;
  const conv = await MB.Conversion.init({input, output, video: {codec: 'avc', width: W, height: H, fit: 'fill', bitrate}, audio: {bitrate: 128e3}, showWarnings: false});
  const vDropped = conv.discardedTracks.some(d => d.track === vt);
  if (!conv.isValid || vDropped) throw new Error('This browser cannot read the video format of this clip (often iPhone HEVC in Chrome on some computers).');
  conv.onProgress = p => report('Shrinking the clip for the web… ' + Math.round(p * 100) + '%', .05 + .45 * p);
  await conv.execute();
  return {blob: new Blob([output.target.buffer], {type: 'video/mp4'}), w: W, h: H};
}
const file_is_mp4 = info => /\.mp4$/i.test(info.name || '') || info.mime === 'video/mp4';

/* poster frame (JPEG) from the clip */
async function poster(blob, at = 0.5){
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(blob);
  await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error('poster')); setTimeout(rej, 20000); });
  try { v.currentTime = Math.min(at, (v.duration || 1) / 3); await new Promise(r => { v.onseeked = r; setTimeout(r, 4000); }); } catch(e){}
  const W = v.videoWidth, H = v.videoHeight;
  const mk = async max => { const s = Math.min(1, max / Math.max(W, H)); const cv = document.createElement('canvas'); cv.width = Math.round(W * s); cv.height = Math.round(H * s); const x = cv.getContext('2d'); x.drawImage(v, 0, 0, cv.width, cv.height);
    let b = await new Promise(r => cv.toBlob(r, 'image/webp', .8)); if (!b || b.type !== 'image/webp') b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .84)); return {blob: b, w: cv.width, h: cv.height, cv}; };
  const d = await mk(1600), t = await mk(720);
  URL.revokeObjectURL(v.src);
  return {d, t};
}

async function processVideo(file, defaults, report){
  const sb = DCD.sb;
  report('Reading the clip…', 0);
  let info;
  try { info = await inspect(file); } catch(e){ throw new Error('This clip could not be read. Try an MP4 or MOV from your phone.'); }
  info.name = file.name; info.size = file.size; info.mime = file.type;
  if (info.duration > MAX_SECONDS + 0.5) throw new Error(`This clip is ${clock(info.duration)} long. Please trim it to ${MAX_SECONDS} seconds or less on your phone (Photos → Edit → drag the ends) and upload it again.`);
  let out = null;
  if (info.canDecode){
    try { out = await toWebMp4(info, report); } catch(e){ console.warn(e); out = null; if (!/\.(mp4|m4v)$/i.test(file.name) && info.codec !== 'avc') throw e; }
  } else if (info.codec !== 'avc') {
    throw new Error('This browser cannot read this clip\'s format (often iPhone HEVC). On the iPhone: Settings → Camera → Formats → "Most Compatible", or share the clip as MP4, then upload again.');
  }
  const videoBlob = out ? out.blob : file;
  const vType = out ? 'video/mp4' : (/\.mov$/i.test(file.name) ? 'video/quicktime' : (file.type || 'video/mp4'));
  if (vType === 'video/quicktime') throw new Error('This .mov clip could not be converted to MP4 in this browser. Please export it as MP4 and try again.');
  if (videoBlob.size > MAX_BYTES) throw new Error(`This clip is ${fmtMB(videoBlob.size)} after shrinking, over the 50 MB limit. Please trim it shorter.`);
  report('Picking a cover frame…', .52);
  let pos = null; try { pos = await poster(videoBlob); } catch(e){ console.warn('poster', e); }
  const id = crypto.randomUUID(), base = `v/${id}/`;
  const ext = pos && pos.t.blob.type === 'image/webp' ? 'webp' : 'jpg';
  const total = videoBlob.size + (pos ? pos.d.blob.size + pos.t.blob.size : 0); let doneB = 0;
  const put = DCD.put;
  if (pos){ await put('media', base + 'thumb.' + ext, pos.t.blob); doneB += pos.t.blob.size; report('Uploading…', .55 + .43 * doneB / total, URL.createObjectURL(pos.t.blob));
    await put('media', base + 'poster.' + ext, pos.d.blob); doneB += pos.d.blob.size; }
  await put('media', base + 'clip.mp4', new Blob([videoBlob], {type: 'video/mp4'}), l => report(`Uploading the clip… ${fmtMB(l)} of ${fmtMB(videoBlob.size)}`, .55 + .43 * (doneB + l) / total));
  let dom = null; try { if (pos) dom = DCD.dominant ? DCD.dominant(pos.t.cv) : null; } catch(e){}
  const taken = info.created && !isNaN(info.created) ? info.created : (file.lastModified ? new Date(file.lastModified) : null);
  const lat = info.loc ? info.loc.lat : null, lng = info.loc ? info.loc.lng : null;
  const row = {id, media_kind: 'video', path_video: base + 'clip.mp4', path_display: pos ? base + 'poster.' + ext : '', path_thumb: pos ? base + 'thumb.' + ext : '',
    width: pos ? pos.d.w : (out ? out.w : info.w), height: pos ? pos.d.h : (out ? out.h : info.h), bytes_total: total, duration_s: Math.round(info.duration * 10) / 10, video_codec: out ? 'h264' : (info.codec || null),
    taken_at: taken ? taken.toISOString() : null, lat, lng, gps_lat: lat, gps_lng: lng, camera: info.camera || null, dominant: dom,
    section_id: defaults.sectionId || null, tags: defaults.tags || [], state: defaults.state || null,
    park_id: defaults.park === 'auto' ? null : (defaults.park || null), title: defaults.titleFromName ? file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') : null};
  if (defaults.park === 'auto' && lat != null && DCD.nearestPark){ const np = DCD.nearestPark(lat, lng); if (np) row.park_id = np.id; }
  const ins = DCD.must(await sb.from('photos').insert(row).select('*').single());
  DCD.S.photos.unshift(ins);
  if (defaults.albumId) await DCD.addToAlbum(defaults.albumId, [id]);
  report(`Clip ready · ${fmtMB(videoBlob.size)}${out ? ' (shrunk from ' + fmtMB(file.size) + ')' : ''}`, 1);
  return ins;
}

window.DCV = {isVideoFile, processVideo, inspect, poster, MAX_SECONDS, SOFT_SECONDS};
})();
