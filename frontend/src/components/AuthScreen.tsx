import { useEffect, useState, type FormEvent } from "react";
import styled from "styled-components";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { useGame } from "../contexts/useGame";

type Mode = "login" | "register";

const Container = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: url("/animal_crossing_pattern.jpg") repeat;
  font-family: "Cafe24Ssurround", sans-serif;
  padding: 20px;
`;

const Card = styled.div`
  background: rgba(255, 255, 255, 0.96);
  border-radius: 24px;
  padding: 40px 32px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.12);
  text-align: center;
  max-width: 400px;
  width: 100%;
`;

const Title = styled.h1`
  font-size: 28px;
  font-weight: 800;
  color: #2d5a3d;
  margin: 0 0 8px 0;
`;

const Subtitle = styled.p`
  font-size: 13px;
  color: #6b9b7a;
  margin: 0 0 24px 0;
`;

const Tabs = styled.div`
  display: flex;
  background: #eef5f0;
  padding: 4px;
  border-radius: 12px;
  margin-bottom: 24px;
`;

const Tab = styled.button<{ $active: boolean }>`
  flex: 1;
  padding: 10px 0;
  border: none;
  border-radius: 9px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  background: ${({ $active }) => ($active ? "#ffffff" : "transparent")};
  color: ${({ $active }) => ($active ? "#2d5a3d" : "#94b59f")};
  box-shadow: ${({ $active }) =>
    $active ? "0 2px 8px rgba(0,0,0,0.06)" : "none"};
  transition: all 0.18s ease;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const Input = styled.input`
  padding: 14px 18px;
  border: 2px solid #d4e8db;
  border-radius: 12px;
  font-size: 16px;
  outline: none;
  transition: border-color 0.2s;
  text-align: center;
  font-family: inherit;

  &:focus {
    border-color: #69c98e;
  }

  &::placeholder {
    color: #b0ccb8;
  }
`;

const Button = styled.button<{ $isLoading: boolean }>`
  padding: 14px;
  background: ${({ $isLoading }) => ($isLoading ? "#a0c4ab" : "#4caf7d")};
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 700;
  cursor: ${({ $isLoading }) => ($isLoading ? "not-allowed" : "pointer")};
  font-family: inherit;
  transition:
    background 0.2s,
    transform 0.1s;

  &:hover:not(:disabled) {
    background: #3d9b6a;
    transform: translateY(-1px);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }
`;

const ErrorMessage = styled.p`
  color: #e74c3c;
  font-size: 13px;
  margin: 4px 0 0 0;
`;

const Hint = styled.p`
  font-size: 12px;
  color: #8baa97;
  margin: 8px 0 0 0;
`;

const BackLink = styled(Link)`
  display: inline-block;
  margin-top: 20px;
  font-size: 12px;
  color: #6b9b7a;
  text-decoration: none;
  letter-spacing: 0.05em;

  &:hover {
    text-decoration: underline;
  }
`;

export function AuthScreen() {
  const { register, login, isGameStarted, isLoading, error } = useGame();
  const navigate = useNavigate();
  const location = useLocation() as { state?: { from?: string } };
  const [mode, setMode] = useState<Mode>("login");
  const [nickname, setNickname] = useState("");
  const [pin, setPin] = useState("");

  const isValid = nickname.trim().length > 0 && /^\d{4,6}$/.test(pin);
  const submitLabel = mode === "login" ? "로그인" : "회원가입";

  // 이미 로그인 상태면 로그인 화면 머무를 이유 없음.
  useEffect(() => {
    if (isGameStarted) {
      const target = location.state?.from && location.state.from !== "/login"
        ? location.state.from
        : "/world";
      navigate(target, { replace: true });
    }
  }, [isGameStarted, location.state, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValid || isLoading) return;
    try {
      if (mode === "login") {
        await login(nickname.trim(), pin);
      } else {
        await register(nickname.trim(), pin);
      }
    } catch {
      // error는 context에 표시됨
    }
  };

  return (
    <Container>
      <Card>
        <Title>Human Crossing</Title>
        <Subtitle>
          {mode === "login"
            ? "다시 오셨군요! 로그인해 주세요"
            : "처음 오셨네요! 닉네임과 PIN을 만들어주세요"}
        </Subtitle>

        <Tabs>
          <Tab
            type="button"
            $active={mode === "login"}
            onClick={() => setMode("login")}
          >
            로그인
          </Tab>
          <Tab
            type="button"
            $active={mode === "register"}
            onClick={() => setMode("register")}
          >
            회원가입
          </Tab>
        </Tabs>

        <Form onSubmit={handleSubmit}>
          <Input
            type="text"
            placeholder="닉네임"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={20}
            autoFocus
            disabled={isLoading}
          />
          <Input
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="PIN (4~6자리 숫자)"
            value={pin}
            onChange={(e) =>
              setPin(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            maxLength={6}
            disabled={isLoading}
          />
          <Button
            type="submit"
            $isLoading={isLoading}
            disabled={isLoading || !isValid}
          >
            {isLoading ? "처리 중..." : submitLabel}
          </Button>
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <Hint>
            {mode === "login"
              ? "처음이신가요? 위에서 회원가입 탭을 눌러주세요."
              : "이미 계정이 있다면 로그인 탭을 눌러주세요."}
          </Hint>
        </Form>
        <BackLink to="/">← 청첩장으로 돌아가기</BackLink>
      </Card>
    </Container>
  );
}
