import { useState } from "react";
import styled from "styled-components";
import type { WeddingAccount } from "../types/wedding";

const Tabs = styled.div`
  display: flex;
  gap: 4px;
  background: #fffdf8;
  border: 1px solid #ede2cf;
  border-radius: 2px;
  padding: 4px;
  margin-bottom: 16px;
`;

const Tab = styled.button<{ $active: boolean }>`
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 2px;
  background: ${({ $active }) => ($active ? "#4a3d2f" : "transparent")};
  color: ${({ $active }) => ($active ? "#faf6f0" : "#6b5b48")};
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.18em;
  cursor: pointer;
  font-family: inherit;
  text-transform: uppercase;
  transition: background 0.2s ease, color 0.2s ease;
`;

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Card = styled.div`
  border: 1px solid #ede2cf;
  background: #fffdf8;
  border-radius: 2px;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Role = styled.div`
  font-size: 11px;
  letter-spacing: 0.24em;
  color: #a08968;
  font-weight: 600;
  text-transform: uppercase;
`;

const Holder = styled.div`
  font-size: 14px;
  font-weight: 600;
  color: #4a3d2f;
`;

const AccountLine = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: baseline;
  font-size: 14px;
  color: #5a4d3d;
  letter-spacing: 0.02em;

  strong {
    color: #4a3d2f;
    font-weight: 600;
  }
`;

const Actions = styled.div`
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
`;

const ActionButton = styled.button`
  padding: 8px 12px;
  border: 1px solid #d8c9ae;
  background: transparent;
  color: #4a3d2f;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.12em;
  border-radius: 2px;
  cursor: pointer;
  font-family: inherit;
  text-transform: uppercase;
  transition: background 0.2s ease, color 0.2s ease;

  &:hover {
    background: #4a3d2f;
    color: #faf6f0;
    border-color: #4a3d2f;
  }
`;

const KakaoButton = styled.a`
  padding: 8px 12px;
  border: 1px solid #fee500;
  background: #fee500;
  color: #3c1e1e;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  border-radius: 2px;
  cursor: pointer;
  font-family: inherit;
  text-transform: uppercase;
  text-decoration: none;
  transition: filter 0.2s ease;

  &:hover {
    filter: brightness(0.95);
  }
`;

const Toast = styled.div`
  position: fixed;
  bottom: 32px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(20, 16, 12, 0.92);
  color: #faf6f0;
  padding: 10px 18px;
  border-radius: 999px;
  font-size: 12px;
  letter-spacing: 0.12em;
  z-index: 50;
  text-transform: uppercase;
  pointer-events: none;
`;

const Empty = styled.p`
  text-align: center;
  color: #a08968;
  font-size: 13px;
  padding: 20px 0;
`;

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 보안 컨텍스트(http)나 권한 거부 시 fallback
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }
}

type Side = "groom" | "bride";

export function AccountSection({ accounts }: { accounts: WeddingAccount[] }) {
  const [side, setSide] = useState<Side>("groom");
  const [toast, setToast] = useState<string | null>(null);

  const filtered = accounts.filter((a) => a.side === side);
  const groomCount = accounts.filter((a) => a.side === "groom").length;
  const brideCount = accounts.filter((a) => a.side === "bride").length;

  if (accounts.length === 0) return null;

  const handleCopy = async (account: string) => {
    const ok = await copyToClipboard(account);
    setToast(ok ? "계좌번호가 복사되었습니다" : "복사에 실패했습니다");
    window.setTimeout(() => setToast(null), 1800);
  };

  return (
    <>
      <Tabs>
        <Tab
          type="button"
          $active={side === "groom"}
          onClick={() => setSide("groom")}
          disabled={groomCount === 0}
        >
          신랑측
        </Tab>
        <Tab
          type="button"
          $active={side === "bride"}
          onClick={() => setSide("bride")}
          disabled={brideCount === 0}
        >
          신부측
        </Tab>
      </Tabs>

      {filtered.length === 0 ? (
        <Empty>등록된 계좌가 없습니다.</Empty>
      ) : (
        <List>
          {filtered.map((a) => (
            <Card key={a.id}>
              <Role>{a.role}</Role>
              <Holder>{a.holder}</Holder>
              <AccountLine>
                <strong>{a.bank}</strong>
                <span>{a.accountNumber}</span>
              </AccountLine>
              <Actions>
                <ActionButton
                  type="button"
                  onClick={() => handleCopy(a.accountNumber)}
                >
                  복사
                </ActionButton>
                {a.kakaopayUrl && (
                  <KakaoButton
                    href={a.kakaopayUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    카카오페이 송금
                  </KakaoButton>
                )}
              </Actions>
            </Card>
          ))}
        </List>
      )}

      {toast && <Toast>{toast}</Toast>}
    </>
  );
}
