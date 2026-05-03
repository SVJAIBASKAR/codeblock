import { Bot } from 'lucide-react';

type HeaderProps = {
  status: string;
};

export function Header({ status }: HeaderProps) {
  return (
    <header className="topbar">
      <div className="brand">
        <Bot size={24} aria-hidden="true" />
        <div>
          <h1>Robotics Blockly</h1>
          <span>{status}</span>
        </div>
      </div>
    </header>
  );
}
