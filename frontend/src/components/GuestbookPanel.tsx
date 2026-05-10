import { useEffect, useState, type FormEvent } from "react";
import styled from "styled-components";
import { Link } from "react-router-dom";
import { useGame } from "../contexts/useGame";
import type { GuestbookEntry } from "../types/guestbook";
import {
  getGuestbook,
  createGuestbook,
  updateGuestbook,
  deleteGuestbook,
} from "../api/guestbook";
import { useAnimalese } from "../hooks/useAnimalese";

const Card = styled.div`
  width: 100%;
  color: #4a3d2f;
  display: flex;
  flex-direction: column;
`;

const EntryList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Counter = styled.p`
  font-size: 11px;
  letter-spacing: 0.18em;
  color: #a08968;
  margin: 0 0 16px;
  text-align: center;
  text-transform: uppercase;
`;

const WriteForm = styled.form`
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
`;

const TextInput = styled.input`
  flex: 1;
  padding: 12px 14px;
  border: 1px solid #ede2cf;
  border-radius: 2px;
  background: #fffdf8;
  color: #4a3d2f;
  font-size: 14px;
  outline: none;
  font-family: inherit;
  transition: border-color 0.2s ease;

  &:focus {
    border-color: #a08968;
  }

  &::placeholder {
    color: #b8a584;
  }
`;

const SmallButton = styled.button`
  padding: 12px 16px;
  border-radius: 2px;
  border: none;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.12em;
  cursor: pointer;
  font-family: inherit;
  transition: background 0.2s ease;
  white-space: nowrap;
  text-transform: uppercase;
`;

const SubmitButton = styled(SmallButton)`
  background: #4a3d2f;
  color: #faf6f0;

  &:hover {
    background: #2c2620;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

const EntryItem = styled.div`
  padding: 16px 18px;
  border-radius: 2px;
  background: #fffdf8;
  border: 1px solid #ede2cf;
`;

const EntryHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
`;

const AuthorName = styled.span`
  font-weight: 600;
  font-size: 13px;
  color: #4a3d2f;
`;

const EntryDate = styled.span`
  font-size: 11px;
  color: #a08968;
  letter-spacing: 0.04em;
`;

const EntryContent = styled.p`
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: #5a4d3d;
`;

const Actions = styled.div`
  display: flex;
  gap: 6px;
  margin-top: 10px;
`;

const ActionButton = styled(SmallButton)`
  padding: 6px 10px;
  font-size: 10px;
  background: transparent;
  color: #6b5b48;
  border: 1px solid #d8c9ae;

  &:hover {
    background: #4a3d2f;
    color: #faf6f0;
    border-color: #4a3d2f;
  }
`;

const DeleteButton = styled(ActionButton)`
  &:hover {
    background: #b54a3a;
    color: #faf6f0;
    border-color: #b54a3a;
  }
`;

const EmptyText = styled.p`
  text-align: center;
  color: #a08968;
  font-size: 13px;
  padding: 24px 0;
`;

const LoginPrompt = styled.div`
  border: 1px dashed #d8c9ae;
  border-radius: 2px;
  padding: 18px;
  margin-bottom: 16px;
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

export function GuestbookPanel() {
  const { player } = useGame();
  const { speak } = useAnimalese();
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchEntries = async () => {
    try {
      const data = await getGuestbook();
      setEntries(data);
    } catch (err) {
      console.error("방명록 조회 실패:", err);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim() || loading) return;
    setLoading(true);
    try {
      const message = content.trim();
      await createGuestbook(message);
      setContent("");
      speak(message);
      await fetchEntries();
    } catch (err) {
      console.error("방명록 작성 실패:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id: string) => {
    if (!editContent.trim() || loading) return;
    setLoading(true);
    try {
      await updateGuestbook(id, editContent.trim());
      setEditingId(null);
      setEditContent("");
      await fetchEntries();
    } catch (err) {
      console.error("방명록 수정 실패:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("정말 삭제하시겠습니까?")) return;
    try {
      await deleteGuestbook(id);
      await fetchEntries();
    } catch (err) {
      console.error("방명록 삭제 실패:", err);
    }
  };

  return (
    <Card>
      <Counter>{entries.length} Messages</Counter>

      {player ? (
        <WriteForm onSubmit={handleCreate}>
          <TextInput
            placeholder="신랑신부에게 축하의 한마디를 남겨주세요"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={500}
            disabled={loading}
          />
          <SubmitButton type="submit" disabled={!content.trim() || loading}>
            Send
          </SubmitButton>
        </WriteForm>
      ) : (
        <LoginPrompt>
          축하의 한마디를 남기시려면 로그인이 필요합니다.
          <br />
          <Link to="/login">Login</Link>
        </LoginPrompt>
      )}

      <EntryList>
        {entries.length === 0 && (
          <EmptyText>아직 축하 메시지가 없습니다.</EmptyText>
        )}

        {entries.map((entry) => (
          <EntryItem key={entry.id}>
            <EntryHeader>
              <AuthorName>{entry.authorNickname}</AuthorName>
              <EntryDate>
                {new Date(entry.createdAt).toLocaleString("ko-KR")}
              </EntryDate>
            </EntryHeader>

            {editingId === entry.id ? (
              <WriteForm
                onSubmit={(e) => {
                  e.preventDefault();
                  handleUpdate(entry.id);
                }}
              >
                <TextInput
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  maxLength={500}
                  autoFocus
                />
                <SubmitButton type="submit" disabled={!editContent.trim()}>
                  Save
                </SubmitButton>
                <ActionButton type="button" onClick={() => setEditingId(null)}>
                  Cancel
                </ActionButton>
              </WriteForm>
            ) : (
              <>
                <EntryContent>{entry.content}</EntryContent>
                {player && entry.authorId === player.id && (
                  <Actions>
                    <ActionButton
                      onClick={() => {
                        setEditingId(entry.id);
                        setEditContent(entry.content);
                      }}
                    >
                      Edit
                    </ActionButton>
                    <DeleteButton onClick={() => handleDelete(entry.id)}>
                      Delete
                    </DeleteButton>
                  </Actions>
                )}
              </>
            )}
          </EntryItem>
        ))}
      </EntryList>
    </Card>
  );
}
