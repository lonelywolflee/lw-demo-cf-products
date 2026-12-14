import { imageUrl, mediaUrl, toAbsolute, type ImageOptions } from "@demo/shared";
import { useState } from "react";

/**
 * developer-platform/images: 화면 폭에 맞는 크기와 포맷으로 변환한 반응형 이미지.
 * 변환을 쓸 수 없는 환경(로컬 등)에서는 원본으로 대체한다.
 */
export function TransformedImage(props: { src: string; alt: string; widths: number[]; sizes: string; options?: ImageOptions }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <img src={props.src} alt={props.alt} loading="lazy" />;
  const url = (width: number) => imageUrl("", props.src, { fit: "cover", ...props.options, width });
  return (
    <img
      src={url(props.widths[0]!)}
      srcSet={props.widths.map((w) => `${url(w)} ${w}w`).join(", ")}
      sizes={props.sizes}
      alt={props.alt}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

/**
 * developer-platform/media-transformations: 원본 영상에서 만든 썸네일과 무음 미리보기 클립.
 * 카드의 썸네일 칸(4:3)에 맞춰 자른다. fit=cover는 width와 height를 함께 보내야 한다.
 */
export function previewSources(videoUrl: string, width: number) {
  const source = toAbsolute(videoUrl, window.location.origin);
  const height = Math.round((width * 3) / 4);
  return {
    poster: mediaUrl("", source, { mode: "frame", time: 1, width, height, fit: "cover" }),
    clip: mediaUrl("", source, { mode: "video", time: 0, duration: 4, width, height, fit: "cover", audio: false }),
  };
}
