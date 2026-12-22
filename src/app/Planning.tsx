// Client component that mounts the planning board inside an iframe.
// The iframe is same-origin (srcDoc), so its fetch() calls hit this app's
// /api/state route and carry the viewer cookie automatically.
"use client";

export default function Planning({ html }: { html: string }) {
  return (
    <iframe
      srcDoc={html}
      title="Studio planning"
      style={{ border: 0, width: "100vw", height: "100vh", display: "block" }}
    />
  );
}
