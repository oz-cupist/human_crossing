import { useEffect, useRef, useState, type ChangeEvent } from "react";
import styled from "styled-components";
import { Link } from "react-router-dom";
import { useGame } from "../contexts/useGame";
import {
  listGuestPhotos,
  uploadGuestPhoto,
  deleteGuestPhoto,
} from "../api/guestPhotos";
import type { GuestPhoto } from "../types/guestPhoto";

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const UploadCard = styled.div`
  border: 1px dashed #d8c9ae;
  border-radius: 2px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const PreviewBox = styled.div<{ $src?: string }>`
  width: 100%;
  aspect-ratio: 3 / 2;
  background: ${({ $src }) =>
    $src ? `url("${$src}") center / cover, #ece2cf` : "#fffdf8"};
  border: 1px solid #ede2cf;
  border-radius: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #a08968;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background 0.2s ease;

  &:hover {
    background: ${({ $src }) =>
      $src ? `url("${$src}") center / cover, #f7eedc` : "#f7eedc"};
  }
`;

const CaptionInput = styled.input`
  padding: 12px 14px;
  border: 1px solid #ede2cf;
  border-radius: 2px;
  background: #fffdf8;
  color: #4a3d2f;
  font-size: 13px;
  outline: none;
  font-family: inherit;

  &:focus {
    border-color: #a08968;
  }

  &::placeholder {
    color: #b8a584;
  }
`;

const ButtonRow = styled.div`
  display: flex;
  gap: 8px;
  justify-content: flex-end;
`;

const PrimaryButton = styled.button`
  padding: 10px 18px;
  border: none;
  border-radius: 2px;
  background: #4a3d2f;
  color: #faf6f0;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
  font-family: inherit;
  transition: background 0.2s ease;

  &:hover:not(:disabled) {
    background: #2c2620;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

const GhostButton = styled.button`
  padding: 10px 14px;
  border: 1px solid #d8c9ae;
  border-radius: 2px;
  background: transparent;
  color: #6b5b48;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
  font-family: inherit;

  &:hover {
    background: #4a3d2f;
    color: #faf6f0;
    border-color: #4a3d2f;
  }
`;

const HiddenFileInput = styled.input.attrs({ type: "file", accept: "image/*" })`
  display: none;
`;

const ErrorText = styled.p`
  color: #b54a3a;
  font-size: 12px;
  margin: 0;
  text-align: center;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
`;

const PhotoTile = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const PhotoImage = styled.div<{ $src: string }>`
  aspect-ratio: 1;
  background: ${({ $src }) => `url("${$src}") center / cover`}, #ece2cf;
  border-radius: 2px;
  border: 1px solid #ede2cf;
`;

const PhotoMeta = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  color: #6b5b48;
  letter-spacing: 0.04em;
`;

const NicknameTag = styled.span`
  font-weight: 600;
  color: #4a3d2f;
`;

const DeleteLink = styled.button`
  background: transparent;
  border: none;
  color: #a08968;
  font-size: 11px;
  cursor: pointer;
  font-family: inherit;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 0;

  &:hover {
    color: #b54a3a;
  }
`;

const PhotoCaption = styled.p`
  font-size: 11px;
  color: #6b5b48;
  margin: 0;
  line-height: 1.4;
  white-space: pre-wrap;
`;

const Empty = styled.p`
  text-align: center;
  color: #a08968;
  font-size: 13px;
  padding: 18px 0;
`;

const LoginPrompt = styled.div`
  border: 1px dashed #d8c9ae;
  border-radius: 2px;
  padding: 18px;
  text-align: center;
  color: #6b5b48;
  font-size: 13px;
  line-height: 1.6;

  a {
    display: inline-block;
    margin-top: 8px;
    color: #4a3d2f;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-decoration: none;
    border-bottom: 1px solid #4a3d2f;
    text-transform: uppercase;
    font-size: 11px;
  }
`;

export function GuestPhotosSection() {
  const { player } = useGame();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<GuestPhoto[]>([]);
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    try {
      setPhotos(await listGuestPhotos());
    } catch (err) {
      console.error("하객 사진 조회 실패:", err);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  // Object URL 메모리 정리
  useEffect(() => {
    if (!pickedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(pickedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pickedFile]);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (file && !/^image\//.test(file.type)) {
      setError("이미지 파일만 업로드 가능합니다.");
      return;
    }
    if (file && file.size > 10 * 1024 * 1024) {
      setError("파일 크기는 10MB 이하로 제한됩니다.");
      return;
    }
    setError(null);
    setPickedFile(file);
  };

  const reset = () => {
    setPickedFile(null);
    setCaption("");
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleUpload = async () => {
    if (!pickedFile || uploading) return;
    setUploading(true);
    setError(null);
    try {
      await uploadGuestPhoto(pickedFile, caption);
      reset();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "업로드에 실패했습니다.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("정말 삭제하시겠습니까?")) return;
    try {
      await deleteGuestPhoto(id);
      await refresh();
    } catch (err) {
      console.error("사진 삭제 실패:", err);
    }
  };

  return (
    <Wrapper>
      {player ? (
        <UploadCard>
          <PreviewBox
            $src={previewUrl ?? undefined}
            onClick={() => fileInputRef.current?.click()}
          >
            {!previewUrl && "탭하여 사진 선택"}
          </PreviewBox>
          <HiddenFileInput ref={fileInputRef} onChange={handleFile} />
          {pickedFile && (
            <CaptionInput
              placeholder="캡션 (선택)"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={200}
              disabled={uploading}
            />
          )}
          {error && <ErrorText>{error}</ErrorText>}
          {pickedFile && (
            <ButtonRow>
              <GhostButton type="button" onClick={reset} disabled={uploading}>
                Cancel
              </GhostButton>
              <PrimaryButton
                type="button"
                onClick={handleUpload}
                disabled={uploading}
              >
                {uploading ? "Uploading…" : "Upload"}
              </PrimaryButton>
            </ButtonRow>
          )}
        </UploadCard>
      ) : (
        <LoginPrompt>
          하객 사진을 공유하려면 로그인이 필요합니다.
          <br />
          <Link to="/login">Login</Link>
        </LoginPrompt>
      )}

      {photos.length === 0 ? (
        <Empty>아직 공유된 사진이 없습니다.</Empty>
      ) : (
        <Grid>
          {photos.map((p) => (
            <PhotoTile key={p.id}>
              <PhotoImage $src={p.url} />
              <PhotoMeta>
                <NicknameTag>{p.uploaderNickname}</NicknameTag>
                {player?.id === p.uploaderId && (
                  <DeleteLink
                    type="button"
                    onClick={() => handleDelete(p.id)}
                  >
                    Delete
                  </DeleteLink>
                )}
              </PhotoMeta>
              {p.caption && <PhotoCaption>{p.caption}</PhotoCaption>}
            </PhotoTile>
          ))}
        </Grid>
      )}
    </Wrapper>
  );
}
