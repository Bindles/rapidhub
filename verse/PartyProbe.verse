using { /Fortnite.com/Devices }
using { /Fortnite.com/Game }
using { /Fortnite.com/Playspaces }
using { /UnrealEngine.com/Social }
using { /UnrealEngine.com/Temporary/Diagnostics }
using { /Verse.org/AgentGroup }
using { /Verse.org/Simulation }

# ============================================================================
# PARTY PROBE - is GetLocalParty() readable outside the editor?
#
# Throwaway diagnostic device, not part of RapidHub. It prints the party size of
# every player in the session, then a verdict. Nothing to wire: place it in any
# level, launch, and read the lines starting with "PartyProbe:".
#
# Run 1 - Edit session, 1 player. Expect party_size=1. That only proves the call
# compiles and returns. It says nothing about party membership, because you are
# the only player in the session and a broken API also returns a group of one.
# Edit is the control, never the pass case.
#
# Run 2 - PRIVATE session, 2 accounts in one party. A solo third account makes
# it conclusive. Expected after ~10 s:
#     P1 party_size=2
#     P2 party_size=2
#     P3 party_size=1        <- only if you brought a solo account
#     P1=P2 same_party=yes
#     P1=P3 same_party=no
#     P2=P3 same_party=no
# That is a pass: size and identity agree. If the sizes read 2 but every pair
# reads same_party=no, the API exposes a party size but cannot tell you which
# players are in it, and party-only targeting still cannot ship.
#
# If every player still reads 1 after 20 s, party membership is not readable in
# a live session on this build. AC-14 fails: do not ship party-only challenges,
# keep the open-broadcast fallback that RapidHub.verse already implements.
#
# Why the sampling repeats: the client reports its party composition to the
# server shortly after a player joins, and until that report arrives the player
# is treated as their own leader. A single read on spawn can read 1 and be
# correct a few seconds later, so one sample is not a result.
#
# The sample window starts when a player joins and restarts on every join, so
# the two minutes cover the session instead of the empty load-in.
# ============================================================================

party_probe_device := class(creative_device):

    # Seconds between samples. Short enough to catch the join report, long
    # enough not to flood the log.
    @editable
    SampleSeconds : float = 5.0

    # Samples before the probe goes quiet. 24 x 5 s = 2 minutes.
    @editable
    MaxSamples : int = 24

    # Pairwise identity checks are O(n^2). This is a 2-3 account test; above
    # this many players the pair block is skipped instead of flooding the log.
    @editable
    PairLimit : int = 8

    # Stable label per player, since Verse cannot read display names.
    var Order : [player]int = map{}
    var NextIndex : int = 0

    # Bumped on every join. An older sample loop stops at its next tick, so a
    # restart never leaves two loops printing at once.
    var WindowId : int = 0

    OnBegin<override>()<suspends> : void =
        Print("PartyProbe: begin - needs a PRIVATE session with 2+ accounts, 2 of them in one party. Edit session is only the control.")
        GetPlayspace().PlayerAddedEvent().Subscribe(OnPlayerJoined)
        if (GetPlayspace().GetPlayers().Length > 0):
            StartWindow()

    OnPlayerJoined(Player : player) : void =
        Print("PartyProbe: player joined - starting a fresh {MaxSamples}-sample window")
        StartWindow()

    # Sampling starts on a join instead of at device start, so the two minutes
    # are not spent on an empty session during load-in.
    StartWindow() : void =
        set WindowId = WindowId + 1
        spawn { SampleWindow(WindowId) }

    SampleWindow(Id : int)<suspends> : void =
        for (Sample := 1..MaxSamples):
            Sleep(SampleSeconds)
            if (WindowId <> Id):
                return
            TakeSample(Sample)

    IndexPlayer(Player : player) : void =
        if (Existing := Order[Player]):
            return
        set NextIndex = NextIndex + 1
        if (set Order[Player] = NextIndex) {}

    TakeSample(Number : int) : void =
        Players := GetPlayspace().GetPlayers()
        Print("PartyProbe: sample {Number}/{MaxSamples}, players={Players.Length}")

        var MaxSize : int = 0
        for (Player : Players):
            IndexPlayer(Player)
            if (Index := Order[Player]):
                PartySize := Player.GetLocalParty().GetMemberMap().Length
                Print("PartyProbe:   P{Index} party_size={PartySize}")
                if (PartySize > MaxSize):
                    set MaxSize = PartySize

        # Identity is what party-only targeting needs: same size is not enough,
        # the two players must hand back the same group object.
        var SamePairs : int = 0
        if (Players.Length <= PairLimit):
            for (A : Players):
                for (B : Players):
                    if (IndexA := Order[A], IndexB := Order[B], IndexA < IndexB):
                        if (A.GetLocalParty() = B.GetLocalParty()):
                            set SamePairs = SamePairs + 1
                            Print("PartyProbe:   P{IndexA}=P{IndexB} same_party=yes")
                        else:
                            Print("PartyProbe:   P{IndexA}=P{IndexB} same_party=no")
        else:
            Print("PartyProbe:   pair comparisons skipped above {PairLimit} players")

        if (Players.Length < 2):
            Print("PartyProbe: RESULT: not a test - only {Players.Length} player(s) present. Need 2+ accounts.")
            return
        if (MaxSize < 2):
            Print("PartyProbe: RESULT: NOT READABLE - every player reports party_size=1 after the join report should have arrived. Party-only challenges cannot ship on this build.")
            return
        if (SamePairs = 0):
            Print("PartyProbe: RESULT: SIZE ONLY - sizes read {MaxSize} but no pair compared equal, so targeting cannot ship.")
            return
        Print("PartyProbe: RESULT: READABLE - size and identity both work ({SamePairs} same-party pair(s), max size {MaxSize}).")
