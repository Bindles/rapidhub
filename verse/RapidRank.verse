using { /Fortnite.com/Devices }
using { /Verse.org/Simulation }
using { /Verse.org/Verse }
using { /UnrealEngine.com/Temporary/Diagnostics }

# ============================================================================
# RAPIDRANK - persistable rating, stats and session leaderboard
#
# DO NOT ADD THIS FILE TO THE RAPIDHUB PROJECT. RankProfiles would be a
# third persistable weak_map; UEFN allows two, and SeasonProfiles and
# CareerProfiles in RapidHub.verse already use both.
#
# GLOBAL LIMIT, read first: UEFN has no global leaderboard API. Persistence is
# a module-scoped weak_map(player, t) that loads per player, is readable only
# while that player is in the session, and cannot be enumerated. So this file
# can persist each player's record across sessions and rank the players who are
# present now, but it cannot produce a season or lifetime board across everyone
# who has ever played. That needs the same external submission step the
# original uses (Discord or a site). See docs/parity.md.
#
# Deliberately separate from RapidHub.verse until the base compiles. To wire it
# later, add to rapid_hub_device:
#     @editable RankDevice : rank_device = rank_device{}
# and call RankDevice.RecordResult(Winner, Loser) wherever a duel is decided.
#
# Rating is integer points, not Elo: a win is +25, a loss is -15 floored at 0.
# Deterministic, no float math, and it survives a season reset.
# ============================================================================

WIN_POINTS : int = 25
LOSS_POINTS : int = 15
START_RATING : int = 1000
RATING_FLOOR : int = 0

rank_profile := class<final><persistable>:
    Version : int = 1
    Rating : int = START_RATING
    Wins : int = 0
    Losses : int = 0
    Season : int = 1

# Module scope is required for persistence. One of the island's persistent
# player maps; UEFN caps how many an island may declare.
var RankProfiles : weak_map(player, rank_profile) = map{}

rank_device := class(creative_device):

    # Bump this to start a new season. Every record with an older Season is
    # reset to START_RATING with 0 wins and 0 losses on next read.
    @editable
    Season : int = 1

    @editable
    WinPoints : int = WIN_POINTS

    @editable
    LossPoints : int = LOSS_POINTS

    # Stable label per player for the log, since Verse cannot read names.
    var Order : [player]int = map{}
    var NextIndex : int = 0

    OnBegin<override>()<suspends> : void =
        GetPlayspace().PlayerAddedEvent().Subscribe(OnPlayerJoined)
        for (Player : GetPlayspace().GetPlayers()):
            EnsureProfile(Player)
        Print("RapidRank: ready - records persist per player; the board covers this session only.")

    OnPlayerJoined(Player : player) : void =
        EnsureProfile(Player)

    # ---------------------------- profile ----------------------------------

    # Loaded automatically on join. Created on first sight, reset when the
    # season changes. Only valid for players in the current session.
    # Void so join handlers can call it as a plain statement. A value-returning
    # function cannot be the body of a void function in Verse.
    EnsureProfile(Player : player) : void =
        if (Existing := RankProfiles[Player], Existing.Season = Season):
            return
        NewProfile := rank_profile{Season := Season}
        if (set RankProfiles[Player] = NewProfile) {}

    # Safe read for present players. Falls back to a non-persisted default if
    # the record vanished between the ensure and the read.
    ProfileFor(Player : player) : rank_profile =
        EnsureProfile(Player)
        if (Profile := RankProfiles[Player]):
            return Profile
        return rank_profile{}

    # Public so a HUD or billboard can read a rating without the profile type.
    GetRating<public>(Player : player) : int =
        if (Profile := RankProfiles[Player]):
            return Profile.Rating
        return 0

    # ---------------------------- results ----------------------------------

    # The one entry point RapidHub needs. Awards the winner, debits the loser,
    # persists both. Safe to call with a player who has already left: it
    # returns without writing.
    RecordResult<public>(Winner : player, Loser : player) : void =
        if (Winner = Loser):
            return
        if (not RankPlayerPresent(Winner)):
            return
        if (not RankPlayerPresent(Loser)):
            return

        WinnerProfile := ProfileFor(Winner)
        LoserProfile := ProfileFor(Loser)

        NewWinner := rank_profile:
            Version := WinnerProfile.Version
            Rating := WinnerProfile.Rating + WinPoints
            Wins := WinnerProfile.Wins + 1
            Losses := WinnerProfile.Losses
            Season := WinnerProfile.Season

        NewLoser := rank_profile:
            Version := LoserProfile.Version
            Rating := RankFloor(LoserProfile.Rating - LossPoints)
            Wins := LoserProfile.Wins
            Losses := LoserProfile.Losses + 1
            Season := LoserProfile.Season

        if (set RankProfiles[Winner] = NewWinner) {}
        if (set RankProfiles[Loser] = NewLoser) {}
        Print("RapidRank: result - winner {NewWinner.Rating}, loser {NewLoser.Rating}")

    RankPlayerPresent(Player : player)<decides> : void =
        var Found : logic = false
        for (Other : GetPlayspace().GetPlayers()):
            if (Other = Player):
                set Found = true
        Found = true

    RankFloor(Value : int) : int =
        if (Value < RATING_FLOOR):
            return RATING_FLOOR
        return Value

    # ---------------------------- leaderboard ------------------------------

    # Ranks only the players in this session. A place is 1 + the number of
    # present players with a higher rating, so ties share a place.
    PlaceOf(Player : player, Players : []player) : int =
        Profile := ProfileFor(Player)
        var Place : int = 1
        for (Other : Players):
            OtherProfile := ProfileFor(Other)
            if (OtherProfile.Rating > Profile.Rating):
                set Place = Place + 1
        return Place

    ShowLeaderboard<public>() : void =
        Players := GetPlayspace().GetPlayers()
        Print("RapidRank: session leaderboard, {Players.Length} present")
        for (Player : Players):
            IndexPlayer(Player)
            Profile := ProfileFor(Player)
            Place := PlaceOf(Player, Players)
            if (Index := Order[Player]):
                Print("RapidRank:   #{Place} P{Index} rating={Profile.Rating} W={Profile.Wins} L={Profile.Losses}")
        Print("RapidRank: session only - season and lifetime need an external board.")

    IndexPlayer(Player : player) : void =
        if (Existing := Order[Player]):
            return
        set NextIndex = NextIndex + 1
        if (set Order[Player] = NextIndex) {}
