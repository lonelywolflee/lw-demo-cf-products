import { imageUrl, mediaUrl, toAbsolute, type ImageOptions } from "@demo/shared";
import { useState } from "react";

/**
 * developer-platform/images: 화면 폭에 맞는 크기와 포맷으로 변환한 반응형 이미지.
 * 변환을 쓸 수 없는 환경(로컬 등)에서는 원본으로 대체한다.
 */
/** 첫 화면에 보이는 이미지는 eager로 지정해 지연 로딩하지 않는다. */
export function TransformedImage(props: { src: string; alt: string; widths: number[]; sizes: string; options?: ImageOptions; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  const loading = props.eager ? "eager" : "lazy";
  if (failed) return <img src={props.src} alt={props.alt} loading={loading} />;
  const url = (width: number) => imageUrl("", props.src, { fit: "cover", ...props.options, width });
  return (
    <img
      src={url(props.widths[0]!)}
      srcSet={props.widths.map((w) => `${url(w)} ${w}w`).join(", ")}
      sizes={props.sizes}
      alt={props.alt}
      loading={loading}
      onError={() => setFailed(true)}
    />
  );
}

/**
 * developer-platform/media-transformations: 원본 영상에서 만든 썸네일과 무음 미리보기 클립.
 * 폭만 지정해 원본 비율을 유지한다. 카드에서는 자르지 않고 칸 안에 전체를 보여준다.
 */
export function previewSources(videoUrl: string, width: number) {
  const source = toAbsolute(videoUrl, window.location.origin);
  return {
    poster: mediaUrl("", source, { mode: "frame", time: 1, width }),
    clip: mediaUrl("", source, { mode: "video", time: 0, duration: 4, width, audio: false }),
  };
}
