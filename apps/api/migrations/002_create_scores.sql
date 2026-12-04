-- Speedrun leaderboard: cards collected in the run, then time (ties between full collections).
CREATE TABLE scores (
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        text        NOT NULL CHECK (length(name) BETWEEN 1 AND 20),
    cards       integer     NOT NULL CHECK (cards >= 0),
    completed   boolean     NOT NULL,
    level       integer     NOT NULL CHECK (level >= 1),
    defeated    integer     NOT NULL CHECK (defeated >= 0),
    duration_ms integer     NOT NULL CHECK (duration_ms >= 0),
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX scores_ranking_idx ON scores (cards DESC, duration_ms ASC);
