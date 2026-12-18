export interface BoardFrame {
  time: number;
  selected: number;
  compute: number[];
  enemies: {
    id: number;
    progress: number;
    hp: number;
    kind: number;
    lap: number;
    chilled?: boolean;
    burning?: boolean;
  }[];
  shots: { from: number; to: number; age: number; kind: string }[];
  bursts: { progress: number; age: number; color: string }[];
}
