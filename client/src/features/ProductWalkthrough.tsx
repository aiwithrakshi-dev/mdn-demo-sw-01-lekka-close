// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { useRef, useState } from 'react';
import { ArrowRight, Download, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { productVideo } from './product-video-data';
import '@/styles/product-walkthrough.css';

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds) % 60;
  return `${minutes}:${remainder.toString().padStart(2, '0')}`;
}

export function ProductWalkthrough() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const pendingSeekRef = useRef<number | null>(null);
  const [activeChapterId, setActiveChapterId] = useState(productVideo.chapterItems[0]?.id ?? '');
  const [metadataReady, setMetadataReady] = useState(false);
  const [videoError, setVideoError] = useState(false);

  function applyChapterSeek(time: number, chapterId?: string, shouldPlay = true) {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;

    video.currentTime = Math.min(Math.max(time, 0), video.duration);
    pendingSeekRef.current = null;
    if (chapterId) setActiveChapterId(chapterId);
    if (shouldPlay) void video.play().catch(() => undefined);
  }

  function seekToChapter(time: number, chapterId: string) {
    const video = videoRef.current;
    if (!video) return;

    setVideoError(false);
    pendingSeekRef.current = time;
    setActiveChapterId(chapterId);
    if (metadataReady && video.readyState >= 1 && Number.isFinite(video.duration)) {
      applyChapterSeek(time, chapterId);
    } else {
      // Metadata is loaded only after an intentional chapter click; initial preload remains none.
      video.preload = 'metadata';
      video.load();
      void video.play().catch(() => undefined);
    }
  }

  function handleLoadedMetadata() {
    setMetadataReady(true);
    if (pendingSeekRef.current !== null) {
      const pendingTime = pendingSeekRef.current;
      const chapter = [...productVideo.chapterItems].reverse().find(item => item.time <= pendingTime);
      applyChapterSeek(pendingTime, chapter?.id);
    }
  }

  function handleTimeUpdate() {
    const video = videoRef.current;
    if (!video) return;
    const chapter = [...productVideo.chapterItems].reverse().find(item => item.time <= video.currentTime);
    if (chapter) setActiveChapterId(chapter.id);
  }

  function retryVideo() {
    const video = videoRef.current;
    setVideoError(false);
    setMetadataReady(false);
    pendingSeekRef.current = null;
    if (video) {
      video.preload = 'metadata';
      video.load();
    }
  }

  return (
    <section className="product-walkthrough public-section" aria-labelledby="product-walkthrough-heading">
      <div className="public-container">
        <div className="product-walkthrough-heading">
          <div>
            <span className="public-overline">Product walkthrough</span>
            <h2 id="product-walkthrough-heading">See the complete close, from sign-in to review.</h2>
            <p>A real screen recording of the demo workspace, showing the public entry points, close workflow, client portal, settings, administration boundaries and provider contact.</p>
          </div>
          <span className="product-walkthrough-duration">{productVideo.durationLabel}</span>
        </div>

        <div className="product-walkthrough-card">
          <div className="product-walkthrough-media">
            <video
              ref={videoRef}
              className="product-walkthrough-video"
              src={productVideo.src}
              controls
              playsInline
              preload="none"
              poster={productVideo.poster}
              data-duration-seconds={productVideo.durationSeconds}
              data-chapter-count={productVideo.chapterItems.length}
              aria-label="Complete Lekka Close feature tour showing a demo workspace"
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              onError={() => setVideoError(true)}
            >
              <track kind="captions" src={productVideo.captions} srcLang="en" label="English" default />
              <track kind="chapters" src={productVideo.chapters} srcLang="en" label="Chapters" />
              Your browser does not support this player. <a href={productVideo.src}>Download the complete feature tour</a> to watch it locally.
            </video>
            {videoError && (
              <div className="product-walkthrough-error" role="alert">
                <strong>The recording could not be loaded.</strong>
                <span>Try loading it again, or download the MP4 to watch it locally.</span>
                <div className="product-walkthrough-error-actions">
                  <button className="public-button secondary" type="button" onClick={retryVideo}><RotateCcw size={15} /> Retry load</button>
                  <a className="public-button secondary" href={productVideo.src} download><Download size={15} /> Download MP4</a>
                </div>
              </div>
            )}
          </div>

          <div className="product-walkthrough-controls" role="group" aria-label="Complete feature tour chapters">
            <div className="product-walkthrough-controls-head">
              <span className="product-walkthrough-controls-label">Jump to a chapter</span>
              <span className="product-walkthrough-controls-hint">Select a point to play from there</span>
            </div>
            <div className="product-walkthrough-chapters">
              {productVideo.chapterItems.map(chapter => (
                <button
                  className={activeChapterId === chapter.id ? 'is-active' : ''}
                  type="button"
                  key={chapter.id}
                  onClick={() => seekToChapter(chapter.time, chapter.id)}
                  aria-current={activeChapterId === chapter.id ? 'true' : undefined}
                >
                  <span>{chapter.title}</span>
                  <small>{formatTime(chapter.time)}</small>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="product-walkthrough-disclaimer" role="note">Recorded in a demo workspace. Drafts require professional review; no returns are filed, no client message is sent, and no background job is executed. Unrelated workspace details are redacted for privacy.</p>

        <div className="product-walkthrough-footer">
          <details className="product-walkthrough-transcript">
            <summary>Read the complete transcript</summary>
            <p>{productVideo.transcript}</p>
          </details>
          <div className="product-walkthrough-links">
            <a href={productVideo.src} download><Download size={15} /> Download MP4</a>
            <Link to="/login">Try the live demo <ArrowRight size={15} /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
