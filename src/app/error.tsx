'use client';
import Link from 'next/link';

export default function PageError({reset}:{reset:()=>void}) {
    return <section className="ov-wrap ov-page" role="alert">
        <p className="ov-tag">One Vizion Records</p>
        <h1>This page couldn’t load.</h1>
        <p>Try again or return to the label homepage.</p>
        <div className="ov-actions">
            <button className="ov-cta" onClick={reset}>Try again</button>
            <Link className="ov-alt" href="/">Go home</Link>
        </div>
    </section>;
}
