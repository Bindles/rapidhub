using { /Fortnite.com/Devices }
using { /Fortnite.com/Characters }
using { /Fortnite.com/Game }
using { /Fortnite.com/Playspaces }
using { /Fortnite.com/UI }
using { /UnrealEngine.com/Social }
using { /Verse.org/AgentGroup }
using { /Verse.org/Colors }
using { /Verse.org/Random }
using { /Verse.org/Simulation }
using { /Verse.org/Verse }
using { /UnrealEngine.com/Temporary/UI }
using { /UnrealEngine.com/Temporary/SpatialMath }
using { /UnrealEngine.com/Temporary/Diagnostics }

# ============================================================================
# RAPIDHUB - zero-queue 1v1 matchmaking engine for UEFN
#
# One persistent island. 32 players spawn into a warmup FFA. The device pairs
# players into up to 10 enclosed arenas. Waiting for a 1v1 is spent fighting
# in the warmup, so "matchmaking time" is active play time.
#
# The map/arenas are built in UEFN. This file only owns the rules and flow.
# Every @editable array is ordered: arena index 0 uses ArenaSpawnA[0] and
# ArenaSpawnB[0], and so on.
# ============================================================================

# ------------------------------- UI text ------------------------------------

WarmupText<localizes> : message = "Reload warmup · Duels auto-match"
ChallengeSentText<localizes> : message = "Challenge posted · Use board to cancel"
RematchReadyText<localizes>(Seconds : int) : message = "Accept rematch at the board · {Seconds}s"
RematchWaitingText<localizes> : message = "Waiting for opponent to accept"
DuelStartingText<localizes>(Target : int) : message = "Get ready · First to {Target}"
WinText<localizes>(MyScore : int, TheirScore : int) : message = "Victory · {MyScore}–{TheirScore}"
ForfeitWinText<localizes> : message = "Victory · Opponent left"
LoseText<localizes>(MyScore : int, TheirScore : int) : message = "Defeat · {MyScore}–{TheirScore}"
DrawText<localizes>(Score : int) : message = "Draw · {Score}–{Score}"
NoTargetsText<localizes> : message = "No challengers free · Keep fighting"
NoArenaText<localizes> : message = "Courts full · Keep fighting"
DuelAbortedText<localizes> : message = "Duel cancelled · Returning to warmup"
ChallengeNotEligibleText<localizes> : message = "Offer unavailable · Keep fighting"
ChallengeBusyText<localizes> : message = "Board busy · Keep fighting"
ChallengeCooldownText<localizes> : message = "Board on cooldown · Keep fighting"
ChallengeCancelledText<localizes> : message = "Challenge cancelled"
PendingChallengerText<localizes> : message = "Challenge accepted · Waiting for respawn"
PendingTargetText<localizes> : message = "Waiting for challenger to respawn"
ChallengeLostText<localizes> : message = "Challenge ended · Back in rotation"
OpenChallengeText<localizes>(Seconds : int) : message = "Accept challenge at the board · {Seconds}s"

DuelScoreText<localizes>(MyScore : int, TheirScore : int, Target : int, Seconds : int) : message = "{MyScore}–{TheirScore} · First to {Target} · {Seconds}s"
CombatStatsText<localizes>(Score : int, Real : int, Reload : int, RealDeaths : int, ReloadDeaths : int) : message = "Score {Score}   ·   Duel {Real}E/{RealDeaths}D   ·   Reload {Reload}E/{ReloadDeaths}D"
PerformanceText<localizes>(Wins : int, Losses : int, Draws : int, Streak : int, Best : int) : message = "{Wins}W {Losses}L {Draws}D   ·   Elim streak {Streak} (best {Best})"
DamageStatsText<localizes>(Dealt : int, Taken : int) : message = "Damage {Dealt} dealt · {Taken} taken"
PersonalBestsText<localizes>(Sweeps : int, FastestWin : int) : message = "Sweeps {Sweeps} · Fastest win {FastestWin}s"

WriteLog(Text : string) : void =
    Print(Text, ?Duration := 0.0)

# ------------------------------- State --------------------------------------

player_state := class:
    var Wins : int = 0
    var Losses : int = 0
    var Draws : int = 0
    var Score : int = 0
    var DuelElims : int = 0
    var DuelDeaths : int = 0
    var WarmupElims : int = 0
    var WarmupDeaths : int = 0
    var Streak : int = 0
    var BestStreak : int = 0
    var DamageDealt : float = 0.0
    var DamageTaken : float = 0.0
    var CleanSweeps : int = 0
    var FastestWin : ?float = false
    var CombatStatsDirty : logic = true
    var CombatSubscriptions : []cancelable = array{}
    var InDuel : logic = false
    var DuelArena : int = -1
    # True from arena entry until the countdown release. Entry lives stay
    # invulnerable for exactly that window; arena respawns use a timer.
    var InCountdown : logic = false
    # True from duel end until the player is spawned back into the hub.
    var InResult : logic = false
    var InQueue : logic = false
    var HasOutgoing : logic = false
    var HasRematch : logic = false
    var RematchOpponent : ?player = false
    var RematchAccepted : logic = false
    var RematchExpiresAt : float = 0.0
    # A new offer gets a new id. An old expiry coroutine can only clear the
    # offer it was started for, never a newer offer between the same pair.
    var RematchOfferId : int = 0
    # True while an accepted board challenge waits for either player to
    # respawn. Pending players are kept out of the queue so auto-pairing
    # cannot steal them before the challenge starts.
    var InPending : logic = false
    # Absolute simulation time. A float deadline avoids a stale spawned
    # cooldown timer clearing a newer offer's cooldown.
    var CooldownUntil : float = 0.0
    var Bound : logic = false
    # Incremented on every spawn and on join/leave. A bind attempt only
    # succeeds for the serial it started with, so a late retry cannot
    # subscribe to a newer character twice.
    var SpawnSerial : int = 0
    # Uptime logger. JoinedAt is set on PlayerAddedEvent (or device start for
    # players already present). ActiveSeconds only advances while Bound, out
    # of countdown and out of the result beat; load-in and requeue gaps fall
    # out automatically because Bound is false.
    var PIndex : int = 0
    var JoinedAt : float = 0.0
    var ActiveSeconds : float = 0.0
    var ActiveSince : float = -1.0
    var UptimeOpen : logic = false
    var LastDuelId : int = 0
    var QueuedAt : float = -1.0

hud_state := class:
    Canvas : canvas
    Status : text_block
    CombatLabel : text_block
    PerformanceLabel : text_block
    DamageLabel : text_block
    PersonalBestsLabel : text_block
    # Cleared on leave so a rejoin rebuilds the HUD instead of reusing a
    # canvas that belonged to the old player UI.
    var Valid : logic = true

duel := class:
    Arena : int
    P1 : player
    P2 : player
    Id : int = 0
    StartedAt : float = 0.0
    var LiveAt : ?float = false
    var Score1 : int = 0
    var Score2 : int = 0
    var Active : logic = true

    Other(Player : player) : player =
        if (Player = P1):
            P2
        else:
            P1

    ScoreOf(Player : player)<transacts> : int =
        if (Player = P1):
            Score1
        else:
            Score2

    AddScore(Player : player) : void =
        if (Player = P1):
            set Score1 = Score1 + 1
        else:
            set Score2 = Score2 + 1

# ------------------------------- Device -------------------------------------

rapid_hub_device := class(creative_device):

    # Lobby / warmup spawn pads. Put several around the hub. One should be the
    # island start pad; all should have "Respawn Alive Player" enabled.
    @editable
    LobbySpawners : []player_spawner_device = array{}

    # Arena spawn pads, in the same order. Arena i uses A[i] and B[i].
    @editable
    ArenaSpawnA : []player_spawner_device = array{}

    @editable
    ArenaSpawnB : []player_spawner_device = array{}

    # One item granter per loadout slot (AR, shotgun, heals, etc.).
    @editable
    LoadoutGranters : []item_granter_device = array{}

    # Configure this to remove ALL items, so every spawn gets a clean loadout.
    @editable
    ItemRemover : item_remover_device = item_remover_device{}

    # A button device on the Challenge Board in the lobby.
    @editable
    ChallengeButton : button_device = button_device{}

    # Tunables
    @editable
    ElimsToWin : int = 3

    @editable
    DuelSeconds : float = 120.0

    @editable
    CountdownSeconds : float = 1.0

    # A duel does not start its countdown until both newly spawned characters
    # have bound. A slow client can therefore hold the arena briefly instead of
    # entering unprotected or losing the death event. On timeout both players
    # return to the warmup and the arena is freed.
    @editable
    ArenaBindTimeout : float = 8.0

    @editable
    RespawnDelay : float = 1.0

    @editable
    LobbyRespawnDelay : float = 0.6

    # Island Spawn Immunity Time must be 0. Verse owns protection per spawn:
    # 0.5 s in the hub (0 disables), 1.0 s on an arena respawn, and arena
    # entry until the countdown releases. That removes the old 4 s blanket.
    @editable
    HubSpawnProtection : float = 0.5

    @editable
    ArenaRespawnProtection : float = 1.0

    # The spawn event can fire before GetFortCharacter is ready. Retry briefly
    # so a missed bind cannot lose scoring/respawn for the whole life.
    @editable
    BindRetryCount : int = 40

    @editable
    BindRetryDelay : float = 0.25

    # Briefly show the result before returning both players to live warmup.
    @editable
    ResultBeat : float = 0.35

    # Periodic structured uptime samples. 0 disables samples; leave logs remain.
    @editable
    UptimeLogInterval : float = 60.0

    # Board challenges are non-modal. One public offer is live at a time;
    # the countdown is rendered on the HUD and acceptance is a board press.
    @editable
    ChallengeTimeout : float = 15.0

    @editable
    RematchTimeout : float = 15.0

    @editable
    ChallengeCooldown : float = 5.0

    # How long an accepted challenge waits for both players to be alive
    # before it gives up and returns them to the queue. Arena deaths respawn
    # in about 1 s, so this is generous without trapping either player.
    @editable
    PendingChallengeTimeout : float = 5.0

    # When the Social Synergy API reports a present party member, the offer
    # is visible only to that party. If it reports a player as solo (the
    # known v42.10 live-session bug), or no party member is free, the board
    # falls back to an open offer instead of going silent.
    @editable
    EnablePartyChallenges : logic = true

    # Automatic pairing leaves three players in warmup by default.
    @editable
    WarmupReserve : int = 3

    # Keep the warmup active when the island is full.
    @editable
    MaxActiveArenas : int = 10

    var States : [player]player_state = map{}
    var Huds : [player]hud_state = map{}
    var Queue : []player = array{}
    var ArenaBusy : [int]logic = map{}
    var Duels : [int]duel = map{}
    var OpenChallengeActive : logic = false
    var OpenChallenger : ?player = false
    var OpenChallengeId : int = 0
    var OpenChallengePartyOnly : logic = false
    var OpenChallengeExpiresAt : float = 0.0
    var PendingChallengeActive : logic = false
    var PendingChallenger : ?player = false
    var PendingTarget : ?player = false
    var PendingChallengeId : int = 0
    var NextChallengeId : int = 0
    var NextPlayerIndex : int = 1
    var NextDuelId : int = 1
    var NextRematchOfferId : int = 1

    # ---------------------------- lifecycle --------------------------------

    OnBegin<override>()<suspends> : void =
        WriteLog("RapidHub: starting")
        Sleep(0.0)
        Initialize()
        ChallengeButton.InteractedWithEvent.Subscribe(OnChallengeButton)
        GetPlayspace().PlayerAddedEvent().Subscribe(OnPlayerAdded)
        GetPlayspace().PlayerRemovedEvent().Subscribe(OnPlayerRemoved)

        # Players who were already in the island when the device started still
        # need state and UI. SetupPlayer starts the bind retry; the join
        # fallback enqueues them once their character is bound.
        for (Player : GetPlayspace().GetPlayers()):
            spawn { SetupExistingPlayer(Player) }

        spawn { MatchLoop() }
        spawn { RematchLoop() }
        spawn { UptimeLoop() }
        spawn { CombatStatsLoop() }

    Initialize() : void =
        var Index : int = 0
        for (Spawner : ArenaSpawnA):
            if (set ArenaBusy[Index] = false) {}
            Spawner.SpawnedEvent.Subscribe(OnAnySpawned)
            set Index = Index + 1

        for (Spawner : ArenaSpawnB):
            Spawner.SpawnedEvent.Subscribe(OnAnySpawned)

        for (Spawner : LobbySpawners):
            Spawner.SpawnedEvent.Subscribe(OnAnySpawned)

        if (not (ArenaSpawnA.Length = ArenaSpawnB.Length)):
            WriteLog("RapidHub: WARNING - ArenaSpawnA and ArenaSpawnB must have the same length.")
        if (LobbySpawners.Length = 0):
            WriteLog("RapidHub: WARNING - add at least one LobbySpawner.")
        if (ArenaSpawnA.Length = 0):
            WriteLog("RapidHub: WARNING - add at least one arena.")
        if (LoadoutGranters.Length = 0):
            WriteLog("RapidHub: WARNING - add loadout item granters or players will spawn empty.")
        WriteLog("RapidHub: {ArenaSpawnA.Length} arenas / {LobbySpawners.Length} lobby spawns wired.")

    OnPlayerAdded(Player : player) : void =
        StartUptimeWindow(Player, true)
        JoinPlayer(Player)

    # A rejoin reuses the player key with stale flags. Clear every transient
    # flag, invalidate the old HUD and start a fresh uptime window; Wins stay.
    JoinPlayer(Player : player) : void =
        EnsureState(Player)
        # A rejoin that raced PlayerRemoved can still hold an old duel. Finish
        # it for the opponent before clearing the stale flags below.
        if (State := States[Player], State.InDuel = true):
            if (CurrentDuel := Duels[State.DuelArena], CurrentDuel.Active = true, CurrentDuel.Id = State.LastDuelId):
                Opponent := CurrentDuel.Other(Player)
                spawn { FinishDuel(CurrentDuel, option{Opponent}) }
        if (OpenChallengeActive = true, Challenger := OpenChallenger?, SamePlayer[Challenger, Player]):
            CloseOpenChallenge("reset")
        if (PendingChallengeActive = true, PendingInvolves(Player) = true):
            CancelPendingChallenge("reset")
        # A rejoin can also race the opponent's rematch notice. Releasing the
        # opponent here prevents a permanent HasRematch state that would keep
        # them out of the queue forever.
        if (State := States[Player], State.HasRematch = true):
            if (Opponent := State.RematchOpponent?):
                ClearRematchFor(Player)
                TryEnqueue(Opponent)
            else:
                ClearRematchFor(Player)
        ResetTransientState(Player)
        SetupPlayer(Player)

    ResetTransientState(Player : player) : void =
        if (State := States[Player]):
            if (State.InDuel = true, State.DuelArena >= 0):
                FreeArenaIfIdle(State.DuelArena, State.LastDuelId)
            set State.InDuel = false
            set State.DuelArena = -1
            set State.InCountdown = false
            set State.HasOutgoing = false
            set State.HasRematch = false
            set State.RematchOpponent = false
            set State.RematchAccepted = false
            set State.RematchExpiresAt = 0.0
            set State.RematchOfferId = 0
            set State.InPending = false
            set State.CooldownUntil = 0.0
            set State.Bound = false
            set State.SpawnSerial = State.SpawnSerial + 1
            set State.InResult = false
            set State.LastDuelId = 0
            RefreshActive(State)
        RemoveFromQueue(Player, "reset")
        if (Hud := Huds[Player]):
            set Hud.Valid = false

    SetupPlayer(Player : player) : void =
        if (not IsPresent[Player]):
            return
        EnsureState(Player)
        if (State := States[Player]):
            Serial := State.SpawnSerial
            spawn { BindCharacterWithRetry(Player, Serial) }
        GrantLoadout(Player)
        spawn { RefreshHudAfterSpawn(Player) }
        spawn { EnqueueAfterJoin(Player) }

    # A delayed PlayerAdded can remove a player who was already enqueued by the
    # spawn event. Retry once after the bind settles; the normal spawn path
    # wins and TryEnqueue's InQueue guard makes this a no-op.
    EnqueueAfterJoin(Player : player)<suspends> : void =
        Sleep(2.0)
        if (State := States[Player], State.InDuel = false, State.InQueue = false, State.Bound = true, IsPresent[Player]):
            TryEnqueue(Player)

    # ---------------------------- state / UI -------------------------------

    EnsureState(Player : player) : void =
        if (Existing := States[Player]):
            return
        NewState := player_state{ PIndex := NextPlayerIndex }
        set NextPlayerIndex = NextPlayerIndex + 1
        if (set States[Player] = NewState) {}

    # ---------------------------- uptime logger -----------------------------

    IsCountableActive(State : player_state) : logic =
        if (State.UptimeOpen = false):
            return false
        if (State.Bound = false):
            return false
        if (State.InCountdown = true):
            return false
        if (State.InResult = true):
            return false
        true

    SetActive(State : player_state, Active : logic) : void =
        if (Active = true):
            if (State.ActiveSince < 0.0):
                set State.ActiveSince = GetSimulationElapsedTime()
        else:
            if (State.ActiveSince >= 0.0):
                Now := GetSimulationElapsedTime()
                set State.ActiveSeconds = State.ActiveSeconds + (Now - State.ActiveSince)
                set State.ActiveSince = -1.0

    RefreshActive(State : player_state) : void =
        SetActive(State, IsCountableActive(State))

    StartUptimeWindow(Player : player, Force : logic) : void =
        EnsureState(Player)
        if (State := States[Player]):
            if (not IsPresent[Player]):
                return
            if (Force = false, State.UptimeOpen = true):
                return
            Now := GetSimulationElapsedTime()
            set State.JoinedAt = Now
            set State.ActiveSeconds = 0.0
            set State.ActiveSince = -1.0
            set State.InResult = false
            set State.UptimeOpen = true
            RefreshActive(State)
            WriteLog("RapidHub: UPTIME player=P{State.PIndex} event=start joined_at={Now}")

    ActiveSoFar(State : player_state, Now : float) : float =
        var Total : float = State.ActiveSeconds
        if (State.ActiveSince >= 0.0):
            set Total = Total + (Now - State.ActiveSince)
        Total

    LogUptime(State : player_state, Event : string, Now : float) : void =
        Total := Now - State.JoinedAt
        Active := ActiveSoFar(State, Now)
        var Pct : float = 0.0
        if (Total > 0.0):
            set Pct = 100.0 * Active / Total
        WriteLog("RapidHub: UPTIME player=P{State.PIndex} event={Event} active_s={Active} total_s={Total} pct={Pct}")

    FinalizeUptime(State : player_state, Event : string) : void =
        Now := GetSimulationElapsedTime()
        SetActive(State, false)
        LogUptime(State, Event, Now)

    UptimeLoop()<suspends> : void =
        if (UptimeLogInterval > 0.0):
            loop:
                Sleep(UptimeLogInterval)
                Now := GetSimulationElapsedTime()
                for (Player -> State : States):
                    if (State.UptimeOpen = true, IsPresent[Player]):
                        LogUptime(State, "sample", Now)

    TryBindCharacter(Player : player, Serial : int) : void =
        if (State := States[Player], State.Bound = false, State.SpawnSerial = Serial):
            if (Char := Player.GetFortCharacter[]):
                for (Subscription : State.CombatSubscriptions):
                    Subscription.Cancel()
                set State.CombatSubscriptions = array{
                    Char.EliminatedEvent().Subscribe(OnEliminated)
                    Char.DamagedEvent().Subscribe(OnPlayerDamage)
                    Char.DamagedShieldEvent().Subscribe(OnPlayerDamage)
                }
                set State.Bound = true
                ApplySpawnProtection(Player, State, Serial, Char)
                RefreshActive(State)
                # The lobby re-queue timer may fire before the character bind
                # is ready. Retry here so a slow load-in cannot lose the queue
                # entry for the whole life.
                TryEnqueue(Player)

    # Island Spawn Immunity Time is 0; this is the per-spawn replacement.
    # Arena entry stays protected until the countdown release. Arena respawns
    # get a short timer; hub lives get a shorter one. Every timer is keyed to
    # the spawn serial so a new life cannot inherit or clear the wrong window.
    ApplySpawnProtection(Player : player, PState : player_state, Serial : int, Char : fort_character) : void =
        if (PState.InDuel = true):
            Char.SetVulnerability(false)
            if (PState.InCountdown = false):
                if (ArenaRespawnProtection > 0.0):
                    spawn { ClearArenaRespawnProtection(Player, Serial) }
                else:
                    Char.SetVulnerability(true)
        else:
            if (HubSpawnProtection > 0.0):
                Char.SetVulnerability(false)
                spawn { ClearHubSpawnProtection(Player, Serial) }
            else:
                Char.SetVulnerability(true)

    ClearArenaRespawnProtection(Player : player, Serial : int)<suspends> : void =
        Sleep(ArenaRespawnProtection)
        if (PState := States[Player], PState.SpawnSerial = Serial, PState.InDuel = true):
            if (Char := Player.GetFortCharacter[]):
                Char.SetVulnerability(true)

    ClearHubSpawnProtection(Player : player, Serial : int)<suspends> : void =
        Sleep(HubSpawnProtection)
        if (PState := States[Player], PState.SpawnSerial = Serial, PState.InDuel = false):
            if (Char := Player.GetFortCharacter[]):
                Char.SetVulnerability(true)

    # GetFortCharacter can fail on the first frame after a spawn. Retry for a
    # short window instead of leaving the life with no elimination listener.
    BindCharacterWithRetry(Player : player, Serial : int)<suspends> : void =
        EnsureState(Player)
        var Attempts : int = 0
        loop:
            if (State := States[Player], State.SpawnSerial <> Serial):
                return
            if (State := States[Player], State.Bound = true):
                return
            TryBindCharacter(Player, Serial)
            if (State := States[Player], State.Bound = true):
                return
            if (Attempts >= BindRetryCount):
                WriteLog("RapidHub: WARNING - character bind failed after retries; this life cannot score until the next spawn.")
                return
            set Attempts = Attempts + 1
            Sleep(BindRetryDelay)

    EnsureUI(Player : player) : void =
        if (ExistingHud := Huds[Player], ExistingHud.Valid = true):
            return
        if (PlayerUI := GetPlayerUI[Player]):
            Status := text_block:
                DefaultText := WarmupText
                DefaultTextColor := NamedColors.PaleTurquoise
                DefaultTextSize := 32.0
            CombatLabel := text_block{DefaultTextColor := NamedColors.White, DefaultTextSize := 26.0}
            PerformanceLabel := text_block{DefaultTextColor := NamedColors.Gainsboro, DefaultTextSize := 24.0}
            DamageLabel := text_block{DefaultTextColor := NamedColors.Gainsboro, DefaultTextSize := 24.0}
            PersonalBestsLabel := text_block{DefaultTextColor := NamedColors.Gainsboro, DefaultTextSize := 24.0}

            HudStack := stack_box:
                Orientation := orientation.Vertical
                Slots := array:
                    stack_box_slot{Widget := Status, HorizontalAlignment := horizontal_alignment.Left, Padding := margin{Bottom := 5.0}}
                    stack_box_slot{Widget := CombatLabel, HorizontalAlignment := horizontal_alignment.Left}
                    stack_box_slot{Widget := PerformanceLabel, HorizontalAlignment := horizontal_alignment.Left}
                    stack_box_slot{Widget := DamageLabel, HorizontalAlignment := horizontal_alignment.Left}
                    stack_box_slot{Widget := PersonalBestsLabel, HorizontalAlignment := horizontal_alignment.Left}

            HudPanel := overlay:
                Slots := array:
                    overlay_slot:
                        Widget := color_block{DefaultColor := NamedColors.Black, DefaultOpacity := 0.68, DefaultDesiredSize := vector2{X := 590.0, Y := 0.0}}
                        HorizontalAlignment := horizontal_alignment.Fill
                        VerticalAlignment := vertical_alignment.Fill
                    overlay_slot:
                        Widget := HudStack
                        HorizontalAlignment := horizontal_alignment.Left
                        Padding := margin{Left := 12.0, Right := 12.0, Top := 8.0, Bottom := 8.0}

            HudCanvas := canvas:
                Slots := array:
                    canvas_slot:
                        Anchors := anchors{Minimum := vector2{X := 0.02, Y := 0.08}, Maximum := vector2{X := 0.02, Y := 0.08}}
                        Alignment := vector2{X := 0.0, Y := 0.0}
                        SizeToContent := true
                        Widget := HudPanel

            PlayerUI.AddWidget(HudCanvas)
            if (set Huds[Player] = hud_state{Canvas := HudCanvas, Status := Status, CombatLabel := CombatLabel, PerformanceLabel := PerformanceLabel, DamageLabel := DamageLabel, PersonalBestsLabel := PersonalBestsLabel, Valid := true}) {}
            PersonalBestsLabel.SetVisibility(widget_visibility.Collapsed)
            RefreshCombatStats(Player)
            UpdateHud(Player)

    CombatStatsLoop()<suspends> : void =
        loop:
            Sleep(2.0)
            for (Player : GetPlayspace().GetPlayers()):
                if (State := States[Player], State.CombatStatsDirty = true):
                    RefreshCombatStats(Player)

    RefreshCombatStats(Player : player) : void =
        if (State := States[Player], Hud := Huds[Player], Hud.Valid = true):
            set State.CombatStatsDirty = false
            Dealt := if (Rounded := Round[State.DamageDealt]) then Rounded else 0
            Taken := if (Rounded := Round[State.DamageTaken]) then Rounded else 0
            Hud.CombatLabel.SetText(CombatStatsText(State.Score, State.DuelElims, State.WarmupElims, State.DuelDeaths, State.WarmupDeaths))
            Hud.PerformanceLabel.SetText(PerformanceText(State.Wins, State.Losses, State.Draws, State.Streak, State.BestStreak))
            Hud.DamageLabel.SetText(DamageStatsText(Dealt, Taken))
            if (Fastest := State.FastestWin?, Seconds := Ceil[Fastest]):
                Hud.PersonalBestsLabel.SetText(PersonalBestsText(State.CleanSweeps, Seconds))
                Hud.PersonalBestsLabel.SetVisibility(widget_visibility.Visible)

    UpdateHud(Player : player) : void =
        if (State := States[Player], Hud := Huds[Player], Hud.Valid = true, IsPresent[Player]):
            # Keep the result visible through the return to the warmup.
            if (State.InResult = true):
                return
            Hud.Status.SetTextColor(NamedColors.PaleTurquoise)
            if (State.InPending = true):
                if (LocalPendingChallenger := PendingChallenger?):
                    if (SamePlayer[LocalPendingChallenger, Player]):
                        Hud.Status.SetText(PendingChallengerText)
                    else:
                        Hud.Status.SetText(PendingTargetText)
                else:
                    Hud.Status.SetText(PendingTargetText)
                return
            if (State.HasRematch = true):
                if (State.RematchAccepted = true):
                    Hud.Status.SetText(RematchWaitingText)
                else:
                    Hud.Status.SetText(RematchReadyText(RematchSecondsLeft(State)))
                return
            if (State.InDuel = true):
                Hud.Status.SetTextColor(NamedColors.Khaki)
                # Entry waiting and the 1 s countdown are not a 0-0 duel. Keep
                # the readiness message until EndDuelCountdown.
                if (State.InCountdown = true):
                    Hud.Status.SetText(DuelStartingText(ElimsToWin))
                    return
                if (CurrentDuel := Duels[State.DuelArena], LiveAt := CurrentDuel.LiveAt?, Seconds := Ceil[Max(0.0, LiveAt + DuelSeconds - GetSimulationElapsedTime())]):
                    Hud.Status.SetText(DuelScoreText(CurrentDuel.ScoreOf(Player), CurrentDuel.ScoreOf(CurrentDuel.Other(Player)), ElimsToWin, Seconds))
                    return
            if (State.HasOutgoing = true):
                Hud.Status.SetText(ChallengeSentText)
                return
            if (OpenChallengeActive = true, IsOpenChallengeEligible(Player) = true):
                Hud.Status.SetText(OpenChallengeText(OpenChallengeSecondsLeft()))
                return
            Hud.Status.SetText(WarmupText)

    SetStatus(Player : player, Msg : message, ?Tint : color = NamedColors.PaleTurquoise) : void =
        if (Hud := Huds[Player], Hud.Valid = true, IsPresent[Player]):
            Hud.Status.SetTextColor(Tint)
            Hud.Status.SetText(Msg)

    RefreshAllHuds() : void =
        for (Player : GetPlayspace().GetPlayers()):
            UpdateHud(Player)

    OpenChallengeSecondsLeft() : int =
        Now := GetSimulationElapsedTime()
        Remaining := OpenChallengeExpiresAt - Now
        var Seconds : int = 0
        if (Remaining > 0.0, Rounded := Ceil[Remaining]):
            set Seconds = Rounded
        return Seconds

    PartyLabel(PartyOnly : logic) : string =
        var Label : string = "open"
        if (PartyOnly = true):
            set Label = "party"
        return Label

    RematchSecondsLeft(State : player_state)<transacts> : int =
        Now := GetSimulationElapsedTime()
        Remaining := State.RematchExpiresAt - Now
        var Seconds : int = 0
        if (Remaining > 0.0, Rounded := Ceil[Remaining]):
            set Seconds = Rounded
        return Seconds

    # ShowRematch writes the offer once; this ticker keeps the 15 s countdown
    # live for both players until the offer expires or is accepted.
    RematchLoop()<suspends> : void =
        loop:
            Sleep(0.5)
            for (Player : GetPlayspace().GetPlayers()):
                if (State := States[Player], State.HasRematch = true, State.RematchAccepted = false):
                    UpdateHud(Player)

    # ---------------------------- challenge flow ---------------------------

    OnChallengeButton(Agent : agent) : void =
        if (Player := player[Agent]):
            HandleChallengeBoard(Player)

    # The board is the only challenge input. Every branch is a real world
    # interaction, so no HUD widget can capture movement, aim or fire.
    HandleChallengeBoard(Player : player) : void =
        if (State := States[Player]):
            if (State.InDuel = true):
                return
            if (State.InResult = true):
                return
            if (PendingChallengeActive = true):
                if (LocalPendingChallenger := PendingChallenger?):
                    if (SamePlayer[LocalPendingChallenger, Player]):
                        SetStatus(Player, PendingChallengerText)
                    else:
                        if (LocalPendingTarget := PendingTarget?):
                            if (SamePlayer[LocalPendingTarget, Player]):
                                SetStatus(Player, PendingTargetText)
                            else:
                                SetStatus(Player, ChallengeBusyText)
                        else:
                            SetStatus(Player, ChallengeBusyText)
                else:
                    SetStatus(Player, ChallengeBusyText)
                return
            if (State.HasRematch = true):
                AcceptRematch(Player)
                return
            if (OpenChallengeActive = true):
                if (Challenger := OpenChallenger?):
                    if (SamePlayer[Challenger, Player]):
                        CloseOpenChallenge("cancel")
                        SetStatus(Player, ChallengeCancelledText)
                        return
                if (IsOpenChallengeEligible(Player) = true):
                    AcceptOpenChallenge(Player)
                else:
                    SetStatus(Player, ChallengeNotEligibleText)
                return
            if (State.HasOutgoing = true):
                set State.HasOutgoing = false
            PostChallenge(Player)

    PostChallenge(Player : player) : void =
        if (State := States[Player]):
            if (State.InDuel = true):
                return
            if (State.InResult = true):
                return
            if (State.Bound = false):
                return
            if (not IsPresent[Player]):
                return

            Now := GetSimulationElapsedTime()
            if (Now < State.CooldownUntil):
                SetStatus(Player, ChallengeCooldownText)
                return
            if (State.HasOutgoing = true):
                return
            if (State.HasRematch = true):
                return
            if (State.InPending = true):
                return
            if (OpenChallengeActive = true):
                SetStatus(Player, ChallengeBusyText)
                return
            if (PendingChallengeActive = true):
                SetStatus(Player, ChallengeBusyText)
                return

            # A player with a present party member gets a party-only offer.
            # If the Social API reports solo (the live-session bug), or no
            # party member is free, this falls through to the open broadcast.
            var PartyOnly : logic = false
            if (EnablePartyChallenges = true, HasEligiblePartyTarget(Player) = true):
                set PartyOnly = true

            var TargetCount : int = 0
            for (Other : GetPlayspace().GetPlayers()):
                if (IsOpenChallengeEligibleFor(Other, Player, PartyOnly) = true):
                    set TargetCount = TargetCount + 1

            if (TargetCount = 0):
                SetStatus(Player, NoTargetsText)
                return

            set NextChallengeId = NextChallengeId + 1
            ChallengeId := NextChallengeId
            set OpenChallengeActive = true
            set OpenChallenger = option{Player}
            set OpenChallengeId = ChallengeId
            set OpenChallengePartyOnly = PartyOnly
            set OpenChallengeExpiresAt = Now + ChallengeTimeout
            set State.HasOutgoing = true

            PartyMode := PartyLabel(PartyOnly)
            WriteLog("RapidHub: CHALLENGE event=open id={ChallengeId} challenger=P{State.PIndex} party_only={PartyMode} targets={TargetCount} at={Now}")
            RefreshAllHuds()
            spawn { RunOpenChallenge(ChallengeId) }

    RunOpenChallenge(Id : int)<suspends> : void =
        loop:
            Sleep(1.0)
            if (OpenChallengeActive = false):
                return
            if (OpenChallengeId <> Id):
                return
            Now := GetSimulationElapsedTime()
            if (Now >= OpenChallengeExpiresAt):
                CloseOpenChallenge("expire")
                return
            RefreshAllHuds()

    CloseOpenChallenge(Reason : string) : void =
        if (OpenChallengeActive = false):
            return
        Id := OpenChallengeId
        var ChallengerOpt : ?player = OpenChallenger
        set OpenChallengeActive = false
        set OpenChallengePartyOnly = false
        set OpenChallengeExpiresAt = 0.0
        set OpenChallenger = false
        set OpenChallengeId = 0
        if (Challenger := ChallengerOpt?):
            if (State := States[Challenger]):
                set State.HasOutgoing = false
                set State.CooldownUntil = GetSimulationElapsedTime() + ChallengeCooldown
            UpdateHud(Challenger)
        ClosedAt := GetSimulationElapsedTime()
        WriteLog("RapidHub: CHALLENGE event=close id={Id} reason={Reason} at={ClosedAt}")
        RefreshAllHuds()

    IsOpenChallengeEligible(Player : player)<transacts> : logic =
        if (Challenger := OpenChallenger?):
            return IsOpenChallengeEligibleFor(Player, Challenger, OpenChallengePartyOnly)
        false

    HasEligibleOpenTarget()<transacts> : logic =
        for (Other : GetPlayspace().GetPlayers()):
            if (IsOpenChallengeEligible(Other) = true):
                return true
        false

    IsOpenChallengeEligibleFor(Player : player, Challenger : player, PartyOnly : logic)<transacts> : logic =
        if (SamePlayer[Player, Challenger]):
            return false
        if (not IsPresent[Player]):
            return false
        if (State := States[Player]):
            if (State.Bound = false):
                return false
            if (State.InDuel = true):
                return false
            if (State.InResult = true):
                return false
            if (State.InPending = true):
                return false
            if (State.HasRematch = true):
                return false
            if (State.HasOutgoing = true):
                return false
            if (PartyOnly = true, not SameParty[Player, Challenger]):
                return false
            return true
        false

    HasEligiblePartyTarget(Challenger : player)<transacts> : logic =
        for (Other : GetPlayspace().GetPlayers()):
            if (not SamePlayer[Other, Challenger]):
                if (IsOpenChallengeEligibleFor(Other, Challenger, true) = true):
                    return true
        false

    AcceptOpenChallenge(Target : player) : void =
        if (OpenChallengeActive = true):
            if (Challenger := OpenChallenger?):
                if (IsOpenChallengeEligibleFor(Target, Challenger, OpenChallengePartyOnly) = false):
                    SetStatus(Target, ChallengeNotEligibleText)
                    return
                Id := OpenChallengeId
                PartyOnly := OpenChallengePartyOnly
                CloseOpenChallenge("accept")
                RemoveFromQueue(Challenger, "challenge")
                RemoveFromQueue(Target, "challenge")
                if (StateC := States[Challenger], StateT := States[Target]):
                    set StateC.InPending = true
                    set StateT.InPending = true
                    Now := GetSimulationElapsedTime()
                    PartyMode := PartyLabel(PartyOnly)
                    WriteLog("RapidHub: CHALLENGE event=accept id={Id} challenger=P{StateC.PIndex} target=P{StateT.PIndex} party_only={PartyMode} at={Now}")
                    set PendingChallengeActive = true
                    set PendingChallengeId = Id
                    set PendingChallenger = option{Challenger}
                    set PendingTarget = option{Target}
                    SetStatus(Challenger, PendingChallengerText)
                    SetStatus(Target, PendingTargetText)
                    ChallengeStarted := TryStartPendingChallenge()
                    if (ChallengeStarted = false, PendingChallengeActive = true):
                        spawn { WaitForPendingChallenge(Id, Challenger, Target) }

    # An accepted challenge can land while one player is dead. Keep both out
    # of the queue and start as soon as both have a live character; the
    # 0.6 s hub respawn makes this window short. This is also the no-arena
    # path: if the start fails, both are put back in the queue.
    TryStartPendingChallenge() : logic =
        if (PendingChallengeActive = false):
            return false
        if (Challenger := PendingChallenger?, Target := PendingTarget?):
            if (StateC := States[Challenger], StateT := States[Target]):
                if (StateC.Bound = true, StateT.Bound = true, StateC.InDuel = false, StateT.InDuel = false, StateC.InResult = false, StateT.InResult = false, StateC.InPending = true, StateT.InPending = true, IsPresent[Challenger], IsPresent[Target]):
                    set PendingChallengeActive = false
                    set PendingChallenger = false
                    set PendingTarget = false
                    set StateC.InPending = false
                    set StateT.InPending = false
                    DuelStarted := StartDuel(Challenger, Target)
                    if (DuelStarted = true):
                        return true
                    TryEnqueue(Challenger)
                    TryEnqueue(Target)
                    SetStatus(Challenger, NoArenaText)
                    SetStatus(Target, NoArenaText)
                    return false
        false

    WaitForPendingChallenge(Id : int, Challenger : player, Target : player)<suspends> : void =
        var Elapsed : float = 0.0
        loop:
            Sleep(0.25)
            set Elapsed = Elapsed + 0.25
            if (PendingChallengeActive = false):
                return
            if (PendingChallengeId <> Id):
                return
            if (not IsPresent[Challenger]):
                CancelPendingChallenge("challenger_left")
                return
            if (not IsPresent[Target]):
                CancelPendingChallenge("target_left")
                return
            if (StateC := States[Challenger], StateT := States[Target]):
                if (StateC.InDuel = true):
                    CancelPendingChallenge("duel")
                    return
                if (StateT.InDuel = true):
                    CancelPendingChallenge("duel")
                    return
                if (StateC.HasRematch = true):
                    CancelPendingChallenge("rematch")
                    return
                if (StateT.HasRematch = true):
                    CancelPendingChallenge("rematch")
                    return
            ChallengeStarted := TryStartPendingChallenge()
            if (ChallengeStarted = true):
                return
            if (PendingChallengeActive = false):
                return
            if (Elapsed >= PendingChallengeTimeout):
                CancelPendingChallenge("timeout")
                return

    CancelPendingChallenge(Reason : string) : void =
        if (PendingChallengeActive = false):
            return
        var ChallengerOpt : ?player = PendingChallenger
        var TargetOpt : ?player = PendingTarget
        set PendingChallengeActive = false
        set PendingChallenger = false
        set PendingTarget = false
        if (Challenger := ChallengerOpt?):
            if (State := States[Challenger]):
                set State.InPending = false
            TryEnqueue(Challenger)
            SetStatus(Challenger, ChallengeLostText)
        if (Target := TargetOpt?):
            if (State := States[Target]):
                set State.InPending = false
            TryEnqueue(Target)
            SetStatus(Target, ChallengeLostText)
        CancelledAt := GetSimulationElapsedTime()
        WriteLog("RapidHub: CHALLENGE event=pending_cancel reason={Reason} at={CancelledAt}")

    PendingInvolves(Player : player)<transacts> : logic =
        if (Challenger := PendingChallenger?):
            if (SamePlayer[Challenger, Player]):
                return true
        if (Target := PendingTarget?):
            if (SamePlayer[Target, Player]):
                return true
        false

    # ---------------------------- rematch flow -----------------------------

    ShowRematch(A : player, B : player) : void =
        if (IsPresent[A], IsPresent[B], StateA := States[A], StateB := States[B]):
            if (StateA.InDuel = true):
                return
            if (StateB.InDuel = true):
                return
            if (StateA.HasRematch = true):
                return
            if (StateB.HasRematch = true):
                return
            if (StateA.HasOutgoing = true):
                return
            if (StateB.HasOutgoing = true):
                return
            if (StateA.InPending = true):
                return
            if (StateB.InPending = true):
                return

            set StateA.HasRematch = true
            set StateA.RematchOpponent = option{B}
            set StateA.RematchAccepted = false
            OfferId := NextRematchOfferId
            set NextRematchOfferId = NextRematchOfferId + 1
            ExpiresAt := GetSimulationElapsedTime() + RematchTimeout
            set StateA.RematchOfferId = OfferId
            set StateA.RematchExpiresAt = ExpiresAt
            set StateB.HasRematch = true
            set StateB.RematchOpponent = option{A}
            set StateB.RematchAccepted = false
            set StateB.RematchOfferId = OfferId
            set StateB.RematchExpiresAt = ExpiresAt

            # The offer owns both players for its 15 s window. Removing them
            # from the queue is what makes a mutual rematch possible instead
            # of losing one player to the next auto-pair.
            RemoveFromQueue(A, "rematch")
            RemoveFromQueue(B, "rematch")
            UpdateHud(A)
            UpdateHud(B)
            LoggedAt := GetSimulationElapsedTime()
            WriteLog("RapidHub: REMATCH event=offer p1=P{StateA.PIndex} p2=P{StateB.PIndex} at={LoggedAt}")
            spawn { ExpireRematch(A, B, OfferId) }

    ExpireRematch(A : player, B : player, OfferId : int)<suspends> : void =
        Sleep(RematchTimeout)
        if (StateA := States[A], StateB := States[B]):
            # A Sleep can wake a tick early. Wait out the actual deadline, then
            # re-check the offer id: a newer offer may have replaced this one.
            Remaining := StateA.RematchExpiresAt - GetSimulationElapsedTime()
            if (Remaining > 0.0):
                Sleep(Remaining)
            if (StateA.HasRematch = true, StateB.HasRematch = true, StateA.RematchOfferId = OfferId, StateB.RematchOfferId = OfferId):
                Now := GetSimulationElapsedTime()
                if (Now >= StateA.RematchExpiresAt, Now >= StateB.RematchExpiresAt):
                    if (OppA := StateA.RematchOpponent?, OppB := StateB.RematchOpponent?, SamePlayer[OppA, B], SamePlayer[OppB, A]):
                        ClearRematchFor(A)
                        ClearRematchFor(B)
                        TryEnqueue(A)
                        TryEnqueue(B)
                        LoggedAt := GetSimulationElapsedTime()
                        WriteLog("RapidHub: REMATCH event=expire p1=P{StateA.PIndex} p2=P{StateB.PIndex} at={LoggedAt}")

    ClearRematchFor(Player : player) : void =
        if (State := States[Player], State.HasRematch = true):
            if (Opp := State.RematchOpponent?):
                if (OppState := States[Opp], OppState.HasRematch = true, OppState.RematchOfferId = State.RematchOfferId, OppBack := OppState.RematchOpponent?, SamePlayer[OppBack, Player]):
                    set OppState.HasRematch = false
                    set OppState.RematchOpponent = false
                    set OppState.RematchAccepted = false
                    set OppState.RematchExpiresAt = 0.0
                    set OppState.RematchOfferId = 0
                    UpdateHud(Opp)
            set State.HasRematch = false
            set State.RematchOpponent = false
            set State.RematchAccepted = false
            set State.RematchExpiresAt = 0.0
            set State.RematchOfferId = 0
            UpdateHud(Player)

    AcceptRematch(Player : player) : void =
        if (State := States[Player], State.HasRematch = true):
            if (RematchSecondsLeft(State) <= 0):
                return
            if (State.Bound = false):
                SetStatus(Player, RematchWaitingText)
                return
            if (Opp := State.RematchOpponent?):
                if (OppState := States[Opp], OppState.HasRematch = true, OppState.RematchOfferId = State.RematchOfferId, OppBack := OppState.RematchOpponent?, SamePlayer[OppBack, Player]):
                    if (OppState.Bound = false):
                        SetStatus(Player, RematchWaitingText)
                        return
                    set State.RematchAccepted = true
                    UpdateHud(Player)
                    UpdateHud(Opp)
                    if (OppState.RematchAccepted = true):
                        ClearRematchFor(Player)
                        ClearRematchFor(Opp)
                        DuelStarted := StartDuel(Player, Opp)
                        if (DuelStarted = false):
                            TryEnqueue(Player)
                            TryEnqueue(Opp)
                            SetStatus(Player, NoArenaText)
                            SetStatus(Opp, NoArenaText)

    # ---------------------------- arena / matches --------------------------

    FindFreeArena() : int =
        var Found : int = -1
        var Index : int = 0
        for (Spawner : ArenaSpawnA):
            if (Found = -1, Index < MaxActiveArenas, Busy := ArenaBusy[Index], Busy = false):
                set Found = Index
            set Index = Index + 1
        return Found

    # ArenaBusy is only released by the duel that still owns the slot. A
    # delayed finish or rejoin cleanup must not free a newer duel that reused
    # the same arena index.
    FreeArenaIfIdle(Arena : int, ExpectedDuelId : int) : void =
        if (CurrentDuel := Duels[Arena], CurrentDuel.Id = ExpectedDuelId, CurrentDuel.Active = false):
            if (set ArenaBusy[Arena] = false) {}

    StartDuel(P1 : player, P2 : player) : logic =
        var Wait1 : float = -1.0
        var Wait2 : float = -1.0
        if (SamePlayer[P1, P2]):
            return false
        if (not IsPresent[P1]):
            return false
        if (not IsPresent[P2]):
            return false
        if (State1 := States[P1], State2 := States[P2]):
            if (State1.InDuel = true):
                return false
            if (State2.InDuel = true):
                return false
            if (State1.InResult = true):
                return false
            if (State2.InResult = true):
                return false
            if (State1.Bound = false):
                return false
            if (State2.Bound = false):
                return false
            if (State1.InPending = true):
                return false
            if (State2.InPending = true):
                return false
            if (State1.HasRematch = true):
                return false
            if (State2.HasRematch = true):
                return false

            Arena := FindFreeArena()
            if (Arena < 0):
                return false

            if (SpawnA := ArenaSpawnA[Arena], SpawnB := ArenaSpawnB[Arena]):
                if (set ArenaBusy[Arena] = true) {}
                DuelId := NextDuelId
                set NextDuelId = NextDuelId + 1
                Now := GetSimulationElapsedTime()
                NewDuel := duel{Id := DuelId, Arena := Arena, P1 := P1, P2 := P2, StartedAt := Now}
                if (set Duels[Arena] = NewDuel) {}

                set State1.InDuel = true
                set State1.DuelArena = Arena
                set State1.InCountdown = true
                set State1.InResult = false
                set State1.LastDuelId = DuelId
                set State2.InDuel = true
                set State2.DuelArena = Arena
                set State2.InCountdown = true
                set State2.InResult = false
                set State2.LastDuelId = DuelId
                # Invalidate the lobby life before the spawner moves them.
                # Otherwise the readiness handshake could freeze the old
                # character and start the countdown before the arena life
                # exists. OnAnySpawned increments the serial again for the
                # real arena character.
                set State1.Bound = false
                set State1.SpawnSerial = State1.SpawnSerial + 1
                set State2.Bound = false
                set State2.SpawnSerial = State2.SpawnSerial + 1
                RefreshActive(State1)
                RefreshActive(State2)

                if (State1.QueuedAt >= 0.0):
                    set Wait1 = Now - State1.QueuedAt
                if (State2.QueuedAt >= 0.0):
                    set Wait2 = Now - State2.QueuedAt

                RemoveFromQueue(P1, "pair")
                RemoveFromQueue(P2, "pair")
                WriteLog("RapidHub: QUEUE event=pair duel={DuelId} arena={Arena} p1=P{State1.PIndex} p1_wait_s={Wait1} p2=P{State2.PIndex} p2_wait_s={Wait2} depth={Queue.Length} at={Now}")
                WriteLog("RapidHub: DUEL event=start id={DuelId} arena={Arena} p1=P{State1.PIndex} p2=P{State2.PIndex} at={Now}")

                ClearChallengesFor(P1)
                ClearChallengesFor(P2)
                ClearRematchFor(P1)
                ClearRematchFor(P2)
                if (OpenChallengeActive = true, HasEligibleOpenTarget() = false):
                    CloseOpenChallenge("no_targets")
                UpdateHud(P1)
                UpdateHud(P2)

                SpawnA.SpawnPlayer(P1)
                SpawnB.SpawnPlayer(P2)
                spawn { RunDuel(NewDuel) }
                return true
        return false

    # A duel does not visibly start until both newly spawned characters have
    # bound. Each side is frozen as soon as it binds; a client that never
    # binds is returned to the warmup instead of entering unprotected or
    # losing its elimination listener.
    WaitForArenaCharacters(CurrentDuel : duel)<suspends> : logic =
        var Elapsed : float = 0.0
        var P1Ready : logic = false
        var P2Ready : logic = false
        loop:
            if (CurrentDuel.Active = false):
                return false
            if (not IsPresent[CurrentDuel.P1]):
                return false
            if (not IsPresent[CurrentDuel.P2]):
                return false
            if (P1Ready = false):
                FrozenA := TryFreeze(CurrentDuel.P1, CurrentDuel.Arena, CurrentDuel.Id)
                if (FrozenA = true):
                    set P1Ready = true
            if (P2Ready = false):
                FrozenB := TryFreeze(CurrentDuel.P2, CurrentDuel.Arena, CurrentDuel.Id)
                if (FrozenB = true):
                    set P2Ready = true
            if (P1Ready = true, P2Ready = true):
                return true
            if (Elapsed >= ArenaBindTimeout):
                return false
            Sleep(0.1)
            set Elapsed = Elapsed + 0.1

    RunDuel(CurrentDuel : duel)<suspends> : void =
        CharactersReady := WaitForArenaCharacters(CurrentDuel)
        if (CharactersReady = false):
            AbortDuel(CurrentDuel, "bind_timeout")
            return
        FrozenA := TryFreeze(CurrentDuel.P1, CurrentDuel.Arena, CurrentDuel.Id)
        if (FrozenA = false):
            AbortDuel(CurrentDuel, "entry_lost")
            return
        FrozenB := TryFreeze(CurrentDuel.P2, CurrentDuel.Arena, CurrentDuel.Id)
        if (FrozenB = false):
            AbortDuel(CurrentDuel, "entry_lost")
            return
        Sleep(CountdownSeconds)
        # A leave or finish during the countdown owns the next transition.
        # Do not release result stasis or start a live window for it.
        if (CurrentDuel.Active = false):
            return
        EndDuelCountdown(CurrentDuel.P1, CurrentDuel.Arena, CurrentDuel.Id)
        EndDuelCountdown(CurrentDuel.P2, CurrentDuel.Arena, CurrentDuel.Id)
        LiveAt := GetSimulationElapsedTime()
        set CurrentDuel.LiveAt = option{LiveAt}
        WriteLog("RapidHub: DUEL event=live id={CurrentDuel.Id} arena={CurrentDuel.Arena} at={LiveAt} countdown_s={CountdownSeconds}")
        Deadline := LiveAt + DuelSeconds
        loop:
            if (CurrentDuel.Active = false):
                return
            Remaining := Deadline - GetSimulationElapsedTime()
            if (Remaining <= 0.0):
                break
            UpdateHud(CurrentDuel.P1)
            UpdateHud(CurrentDuel.P2)
            Sleep(Min(1.0, Remaining))
        if (CurrentDuel.Active = true):
            if (CurrentDuel.Score1 = CurrentDuel.Score2):
                FinishDuel(CurrentDuel, false)
            else:
                if (CurrentDuel.Score1 > CurrentDuel.Score2):
                    FinishDuel(CurrentDuel, option{CurrentDuel.P1})
                else:
                    FinishDuel(CurrentDuel, option{CurrentDuel.P2})

    # Freeze is also the entry-protection backstop; EndDuelCountdown clears it.
    TryFreeze(Player : player, Arena : int, DuelId : int) : logic =
        if (State := States[Player], State.InDuel = true, State.InResult = false, State.DuelArena = Arena, State.LastDuelId = DuelId, State.Bound = true):
            if (Char := Player.GetFortCharacter[]):
                Char.PutInStasis(stasis_args{AllowTurning := true, AllowFalling := false, AllowEmotes := false})
                Char.SetVulnerability(false)
                return true
        false

    # Both players are already frozen by the readiness handshake. This also
    # acts as the one-call release point when an entry is aborted.
    AbortDuel(CurrentDuel : duel, Reason : string) : void =
        if (CurrentDuel.Active = false):
            return
        # A leave during the readiness handshake is a forfeit, not an abort.
        # OnPlayerRemoved normally starts this finish; the check closes the
        # race if the aborted entry reaches here first.
        if (not IsPresent[CurrentDuel.P1]):
            spawn { FinishDuel(CurrentDuel, option{CurrentDuel.P2}, ?ByForfeit := true) }
            return
        if (not IsPresent[CurrentDuel.P2]):
            spawn { FinishDuel(CurrentDuel, option{CurrentDuel.P1}, ?ByForfeit := true) }
            return
        set CurrentDuel.Active = false
        AbortAt := GetSimulationElapsedTime()
        FreeArenaIfIdle(CurrentDuel.Arena, CurrentDuel.Id)
        for (P : array{CurrentDuel.P1, CurrentDuel.P2}):
            if (State := States[P], State.InDuel = true, State.DuelArena = CurrentDuel.Arena, State.LastDuelId = CurrentDuel.Id):
                set State.InDuel = false
                set State.DuelArena = -1
                set State.InCountdown = false
                set State.InResult = false
                RefreshActive(State)
                RemoveFromQueue(P, "duel_abort")
                SetStatus(P, DuelAbortedText)
                SpawnInLobby(P)
                TryEnqueue(P)
        WriteLog("RapidHub: DUEL event=abort id={CurrentDuel.Id} arena={CurrentDuel.Arena} reason={Reason} at={AbortAt}")

    # End the entry window for this arena. A rejoin or a newer duel is skipped
    # so the release cannot clear a different life's protection.
    EndDuelCountdown(Player : player, Arena : int, DuelId : int) : void =
        if (State := States[Player], State.InDuel = true, State.InResult = false, State.DuelArena = Arena, State.LastDuelId = DuelId):
            set State.InCountdown = false
            RefreshActive(State)
            if (Char := Player.GetFortCharacter[]):
                Char.ReleaseFromStasis()
                Char.SetVulnerability(true)

    # The result beat is a presentation window, not a combat window. Freeze
    # and protect any character that is still standing; a lingering shot must
    # not turn a win into a stale-duel cleanup before the rematch is offered.
    FreezeForResult(Player : player, Arena : int, DuelId : int) : void =
        if (State := States[Player], State.InDuel = true, State.DuelArena = Arena, State.LastDuelId = DuelId):
            if (Char := Player.GetFortCharacter[]):
                Char.PutInStasis(stasis_args{AllowTurning := true, AllowFalling := false, AllowEmotes := false})
                Char.SetVulnerability(false)

    # Mark the result synchronously before the finishing coroutine is spawned.
    # This closes the window where another elimination could score or clear the
    # pending rematch between the winning point and FinishDuel running.
    BeginResult(CurrentDuel : duel) : void =
        for (P : array{CurrentDuel.P1, CurrentDuel.P2}):
            if (PState := States[P], PState.InDuel = true, PState.DuelArena = CurrentDuel.Arena, PState.LastDuelId = CurrentDuel.Id):
                set PState.InResult = true
                RefreshActive(PState)
        FreezeForResult(CurrentDuel.P1, CurrentDuel.Arena, CurrentDuel.Id)
        FreezeForResult(CurrentDuel.P2, CurrentDuel.Arena, CurrentDuel.Id)

    FinishDuel(CurrentDuel : duel, Winner : ?player, ?ByForfeit : logic = false)<suspends> : void =
        if (CurrentDuel.Active = false):
            return
        set CurrentDuel.Active = false
        FinishAt := GetSimulationElapsedTime()
        Duration := FinishAt - CurrentDuel.StartedAt
        BeginResult(CurrentDuel)

        # The result owns a HUD that may have been invalidated during the duel.
        # Create it before writing Win/Lose/Draw so the default warmup text
        # cannot survive the result beat.
        EnsureUI(CurrentDuel.P1)
        EnsureUI(CurrentDuel.P2)

        if (WinnerOpt := Winner?):
            Loser := CurrentDuel.Other(WinnerOpt)
            if (WinnerState := States[WinnerOpt], LoserState := States[Loser]):
                if (WinnerState.LastDuelId = CurrentDuel.Id):
                    set WinnerState.Wins = WinnerState.Wins + 1
                    set WinnerState.Score = WinnerState.Score + 5
                    set WinnerState.CombatStatsDirty = true
                    if (CurrentDuel.ScoreOf(WinnerOpt) >= ElimsToWin):
                        if (CurrentDuel.ScoreOf(Loser) = 0):
                            set WinnerState.CleanSweeps = WinnerState.CleanSweeps + 1
                        if (LiveAt := CurrentDuel.LiveAt?):
                            FightSeconds := FinishAt - LiveAt
                            if (Previous := WinnerState.FastestWin?):
                                set WinnerState.FastestWin = option{Min(Previous, FightSeconds)}
                            else:
                                set WinnerState.FastestWin = option{FightSeconds}
                if (LoserState.LastDuelId = CurrentDuel.Id):
                    set LoserState.Losses = LoserState.Losses + 1
                    set LoserState.CombatStatsDirty = true
                if (WinnerState.InDuel = true, WinnerState.LastDuelId = CurrentDuel.Id):
                    Result := if (ByForfeit = true) then ForfeitWinText else WinText(CurrentDuel.ScoreOf(WinnerOpt), CurrentDuel.ScoreOf(Loser))
                    SetStatus(WinnerOpt, Result, ?Tint := NamedColors.PaleGreen)
                if (LoserState.InDuel = true, LoserState.LastDuelId = CurrentDuel.Id):
                    SetStatus(Loser, LoseText(CurrentDuel.ScoreOf(Loser), CurrentDuel.ScoreOf(WinnerOpt)), ?Tint := NamedColors.LightSalmon)
                WriteLog("RapidHub: DUEL event=end id={CurrentDuel.Id} arena={CurrentDuel.Arena} winner=P{WinnerState.PIndex} loser=P{LoserState.PIndex} score={CurrentDuel.Score1}-{CurrentDuel.Score2} duration_s={Duration} at={FinishAt}")
        else:
            if (P1State := States[CurrentDuel.P1], P2State := States[CurrentDuel.P2]):
                if (P1State.InDuel = true, P1State.LastDuelId = CurrentDuel.Id):
                    set P1State.Draws = P1State.Draws + 1
                    set P1State.CombatStatsDirty = true
                    SetStatus(CurrentDuel.P1, DrawText(CurrentDuel.Score1))
                if (P2State.InDuel = true, P2State.LastDuelId = CurrentDuel.Id):
                    set P2State.Draws = P2State.Draws + 1
                    set P2State.CombatStatsDirty = true
                    SetStatus(CurrentDuel.P2, DrawText(CurrentDuel.Score2))
                WriteLog("RapidHub: DUEL event=end id={CurrentDuel.Id} arena={CurrentDuel.Arena} winner=draw p1=P{P1State.PIndex} p2=P{P2State.PIndex} score={CurrentDuel.Score1}-{CurrentDuel.Score2} duration_s={Duration} at={FinishAt}")

        Sleep(ResultBeat)

        var BothStillInDuel : logic = true
        var P1Still : logic = false
        var P2Still : logic = false
        for (P : array{CurrentDuel.P1, CurrentDuel.P2}):
            if (PState := States[P], PState.InDuel = true, PState.DuelArena = CurrentDuel.Arena, PState.LastDuelId = CurrentDuel.Id):
                set PState.InDuel = false
                set PState.DuelArena = -1
                set PState.InCountdown = false
                RefreshActive(PState)
                RemoveFromQueue(P, "duel_end")
                if (SamePlayer[P, CurrentDuel.P1]):
                    set P1Still = true
                else:
                    set P2Still = true
            else:
                set BothStillInDuel = false

        FreeArenaIfIdle(CurrentDuel.Arena, CurrentDuel.Id)

        # Offer the rematch before either player is spawned back into the hub.
        # The rematch state then blocks TryEnqueue, so the 0.5 s match loop
        # cannot steal one of them between the lobby spawn and the board.
        if (BothStillInDuel = true):
            if (WinnerOpt := Winner?):
                Loser := CurrentDuel.Other(WinnerOpt)
                EnsureUI(WinnerOpt)
                EnsureUI(Loser)
                ShowRematch(WinnerOpt, Loser)
            else:
                EnsureUI(CurrentDuel.P1)
                EnsureUI(CurrentDuel.P2)
                ShowRematch(CurrentDuel.P1, CurrentDuel.P2)

        if (P1Still = true):
            SpawnInLobby(CurrentDuel.P1)
        if (P2Still = true):
            SpawnInLobby(CurrentDuel.P2)

    # ---------------------------- spawn / death ----------------------------

    OnAnySpawned(Agent : agent) : void =
        if (Player := player[Agent]):
            EnsureState(Player)
            if (State := States[Player]):
                Now := GetSimulationElapsedTime()
                if (State.InDuel = false):
                    if (State.InResult = true):
                        WriteLog("RapidHub: DUEL event=lobby id={State.LastDuelId} player=P{State.PIndex} at={Now}")
                    set State.InResult = false
                set State.Bound = false
                set State.SpawnSerial = State.SpawnSerial + 1
                RefreshActive(State)
                Serial := State.SpawnSerial
                spawn { BindCharacterWithRetry(Player, Serial) }
            GrantLoadout(Player)
            spawn { RefreshHudAfterSpawn(Player) }
            if (State := States[Player], State.InDuel = false):
                spawn { RequeueAfterRespawn(Player) }

    GrantLoadout(Player : player) : void =
        ItemRemover.Remove(Player)
        for (Granter : LoadoutGranters):
            Granter.GrantItem(Player)

    OnPlayerDamage(Result : damage_result) : void =
        if (Result.Amount > 0.0, Target := fort_character[Result.Target], TargetAgent := Target.GetAgent[], Victim := player[TargetAgent], Instigator := Result.Instigator?, SourceAgent := Instigator.GetInstigatorAgent[], Attacker := player[SourceAgent], not SamePlayer[Attacker, Victim], VictimState := States[Victim], AttackerState := States[Attacker], VictimState.Bound = true, AttackerState.Bound = true, VictimState.InDuel = AttackerState.InDuel, VictimState.DuelArena = AttackerState.DuelArena):
            set VictimState.DamageTaken = VictimState.DamageTaken + Result.Amount
            set AttackerState.DamageDealt = AttackerState.DamageDealt + Result.Amount
            set VictimState.CombatStatsDirty = true
            set AttackerState.CombatStatsDirty = true

    RecordElimination(Result : elimination_result, Victim : player, VictimState : player_state) : void =
        set VictimState.Streak = 0
        set VictimState.CombatStatsDirty = true
        if (VictimState.InDuel = true):
            set VictimState.DuelDeaths = VictimState.DuelDeaths + 1
        else:
            set VictimState.WarmupDeaths = VictimState.WarmupDeaths + 1
        if (Killer := Result.EliminatingCharacter?, KillerAgent := Killer.GetAgent[], Attacker := player[KillerAgent], not SamePlayer[Attacker, Victim], AttackerState := States[Attacker], AttackerState.InDuel = VictimState.InDuel, AttackerState.DuelArena = VictimState.DuelArena):
            if (VictimState.InDuel = true):
                set AttackerState.DuelElims = AttackerState.DuelElims + 1
                set AttackerState.Score = AttackerState.Score + 3
            else:
                set AttackerState.WarmupElims = AttackerState.WarmupElims + 1
                set AttackerState.Score = AttackerState.Score + 1
            set AttackerState.Streak = AttackerState.Streak + 1
            set AttackerState.BestStreak = Max(AttackerState.BestStreak, AttackerState.Streak)
            set AttackerState.CombatStatsDirty = true

    OnEliminated(Result : elimination_result) : void =
        VictimCharacter := Result.EliminatedCharacter
        if (VictimAgent := VictimCharacter.GetAgent[], Victim := player[VictimAgent]):
            # A lingering hit during the result beat must not start the stale
            # duel path or erase the pending rematch.
            if (State := States[Victim], State.InResult = true, State.InDuel = true):
                return
            if (State := States[Victim], State.Bound = true):
                RecordElimination(Result, Victim, State)
                set State.Bound = false
                set State.SpawnSerial = State.SpawnSerial + 1
                RefreshActive(State)

                if (State.InDuel = true):
                    if (CurrentDuel := Duels[State.DuelArena], CurrentDuel.Active = true, CurrentDuel.Id = State.LastDuelId):
                        Opponent := CurrentDuel.Other(Victim)
                        CurrentDuel.AddScore(Opponent)
                        UpdateHud(Victim)
                        UpdateHud(Opponent)
                        if (CurrentDuel.ScoreOf(Opponent) >= ElimsToWin):
                            BeginResult(CurrentDuel)
                            spawn { FinishDuel(CurrentDuel, option{Opponent}) }
                        else:
                            spawn { RespawnInArena(Victim, State.DuelArena, CurrentDuel.Id, State.SpawnSerial) }
                        return
                    # A missing or already-finished duel object must not leave
                    # the victim dead in an arena. Clear the stale duel state
                    # and respawn into the hub.
                    StaleArena := State.DuelArena
                    StaleDuelId := State.LastDuelId
                    set State.InDuel = false
                    set State.DuelArena = -1
                    set State.InCountdown = false
                    set State.InResult = false
                    RefreshActive(State)
                    if (StaleArena >= 0):
                        FreeArenaIfIdle(StaleArena, StaleDuelId)
                    spawn { RespawnInLobby(Victim, State.SpawnSerial) }
                    return

                spawn { RespawnInLobby(Victim, State.SpawnSerial) }

    # A native respawn, rejoin or transfer invalidates the old death timer.
    RespawnInArena(Player : player, Arena : int, DuelId : int, Serial : int)<suspends> : void =
        Sleep(RespawnDelay)
        if (State := States[Player], IsPresent[Player], State.SpawnSerial = Serial, State.Bound = false, State.InDuel = true, State.DuelArena = Arena, State.LastDuelId = DuelId):
            if (CurrentDuel := Duels[Arena], CurrentDuel.Active = true, CurrentDuel.Id = DuelId):
                if (SamePlayer[Player, CurrentDuel.P1]):
                    if (Spawner := ArenaSpawnA[Arena]):
                        Spawner.SpawnPlayer(Player)
                else:
                    if (Spawner := ArenaSpawnB[Arena]):
                        Spawner.SpawnPlayer(Player)

    RespawnInLobby(Player : player, Serial : int)<suspends> : void =
        Sleep(LobbyRespawnDelay)
        if (State := States[Player], State.SpawnSerial = Serial, State.Bound = false, State.InDuel = false):
            SpawnInLobby(Player)

    SpawnInLobby(Player : player) : void =
        if (IsPresent[Player]):
            # An aborted arena entry can still be in stasis. Release before
            # moving so the lobby life is controllable.
            if (Char := Player.GetFortCharacter[]):
                Char.ReleaseFromStasis()
            if (LobbySpawners.Length > 0):
                Index := GetRandomInt(0, LobbySpawners.Length - 1)
                if (Spawner := LobbySpawners[Index]):
                    Spawner.SpawnPlayer(Player)

    # ---------------------------- queue ------------------------------------

    MatchLoop()<suspends> : void =
        loop:
            Sleep(0.5)
            TryPair()

    # Present players who are not in a duel: the warmup population.
    CountWarmup()<transacts> : int =
        var Count : int = 0
        for (Player : GetPlayspace().GetPlayers()):
            if (State := States[Player], State.InDuel = false, State.InResult = false):
                set Count = Count + 1
        return Count

    # Present players, which decides whether the reserve is active at all.
    # Pulling two players from warmup requires five by default.
    PairingWouldStarveHub()<transacts> : logic =
        Warmup := CountWarmup()
        return logic{Warmup < WarmupReserve + 2}

    TryPair() : void =
        if (Queue.Length >= 2):
            if (P1 := Queue[0], P2 := Queue[1]):
                if (State1 := States[P1], State2 := States[P2]):
                    if (not IsPresent[P1]):
                        RemoveFromQueue(P1, "unbound")
                        return
                    if (not IsPresent[P2]):
                        RemoveFromQueue(P2, "unbound")
                        return
                    if (State1.InDuel = true):
                        RemoveFromQueue(P1, "stale_duel")
                        return
                    if (State2.InDuel = true):
                        RemoveFromQueue(P2, "stale_duel")
                        return
                    if (State1.InPending = true):
                        RemoveFromQueue(P1, "pending")
                        return
                    if (State2.InPending = true):
                        RemoveFromQueue(P2, "pending")
                        return
                    if (State1.HasRematch = true):
                        RemoveFromQueue(P1, "rematch")
                        return
                    if (State2.HasRematch = true):
                        RemoveFromQueue(P2, "rematch")
                        return
                    if (State1.Bound = false):
                        RemoveFromQueue(P1, "unbound")
                        return
                    if (State2.Bound = false):
                        RemoveFromQueue(P2, "unbound")
                        return
                    if (State1.InQueue = true, State2.InQueue = true):
                        if (PairingWouldStarveHub() = true):
                            return
                        DuelStarted := StartDuel(P1, P2)
                        if (DuelStarted = false):
                            return

    TryEnqueue(Player : player) : void =
        if (State := States[Player], State.InDuel = false, State.InResult = false, State.InQueue = false, State.Bound = true, State.HasRematch = false, State.InPending = false, IsPresent[Player]):
            Now := GetSimulationElapsedTime()
            set State.InQueue = true
            set State.QueuedAt = Now
            set Queue = Queue + array{Player}
            WriteLog("RapidHub: QUEUE event=enqueue player=P{State.PIndex} depth={Queue.Length} at={Now}")

    RemoveFromQueue(Player : player, Reason : string) : void =
        var Wait : float = -1.0
        var NewQueue : []player = array{}
        for (P : Queue):
            if (not SamePlayer[P, Player]):
                set NewQueue = NewQueue + array{P}
        set Queue = NewQueue
        if (State := States[Player]):
            if (State.InQueue = true):
                Now := GetSimulationElapsedTime()
                if (State.QueuedAt >= 0.0):
                    set Wait = Now - State.QueuedAt
                WriteLog("RapidHub: QUEUE event=leave player=P{State.PIndex} reason={Reason} wait_s={Wait} depth={Queue.Length} at={Now}")
            set State.InQueue = false
            set State.QueuedAt = -1.0

    # ---------------------------- cleanup ----------------------------------

    ClearChallengesFor(Player : player) : void =
        if (OpenChallengeActive = true, Challenger := OpenChallenger?, SamePlayer[Challenger, Player]):
            CloseOpenChallenge("duel")
        if (State := States[Player], State.HasOutgoing = true):
            set State.HasOutgoing = false
        if (PendingChallengeActive = true, PendingInvolves(Player) = true):
            CancelPendingChallenge("duel")

    OnPlayerRemoved(Player : player) : void =
        if (Hud := Huds[Player]):
            set Hud.Valid = false
        if (State := States[Player]):
            for (Subscription : State.CombatSubscriptions):
                Subscription.Cancel()
            set State.CombatSubscriptions = array{}
            # Invalidate any bind retry still sleeping for this life.
            set State.Bound = false
            set State.SpawnSerial = State.SpawnSerial + 1
            if (State.UptimeOpen = true):
                FinalizeUptime(State, "leave")
                set State.UptimeOpen = false

            RemoveFromQueue(Player, "leave")
            if (State.InDuel = true):
                if (CurrentDuel := Duels[State.DuelArena], CurrentDuel.Active = true, CurrentDuel.Id = State.LastDuelId):
                    Opponent := CurrentDuel.Other(Player)
                    spawn { FinishDuel(CurrentDuel, option{Opponent}, ?ByForfeit := true) }

            # Close an offer this player was running, or a pending challenge
            # they were part of. If they were the last eligible acceptor, the
            # offer has no possible taker and is closed immediately.
            ClearChallengesFor(Player)
            if (OpenChallengeActive = true, HasEligibleOpenTarget() = false):
                CloseOpenChallenge("no_targets")
            if (State.HasRematch = true, RematchOpponent := State.RematchOpponent?):
                ClearRematchFor(Player)
                TryEnqueue(RematchOpponent)
            else:
                ClearRematchFor(Player)

    # ---------------------------- helpers ----------------------------------

    # <decides> so call sites can use it as a real failure test. A function
    # returning logic cannot be used as an if condition in Verse.
    SamePlayer(A : player, B : player)<transacts><decides> : void =
        A = B

    # Two players in the same Epic party receive the same group object.
    # GetLocalParty is documented as a player extension in the Social
    # module. If the live-session bug reports solo players, this simply
    # fails and the board falls back to an open offer.
    SameParty(A : player, B : player)<transacts><decides> : void =
        A.GetLocalParty() = B.GetLocalParty()

    IsPresent(Player : player)<transacts><decides> : void =
        var Found : logic = false
        for (P : GetPlayspace().GetPlayers()):
            if (SamePlayer[P, Player]):
                set Found = true
        Found = true

    SetupExistingPlayer(Player : player)<suspends> : void =
        Sleep(1.0)
        StartUptimeWindow(Player, false)
        SetupPlayer(Player)

    RefreshHudAfterSpawn(Player : player)<suspends> : void =
        Sleep(0.5)
        EnsureUI(Player)
        UpdateHud(Player)

    RequeueAfterRespawn(Player : player)<suspends> : void =
        Sleep(LobbyRespawnDelay)
        TryEnqueue(Player)
