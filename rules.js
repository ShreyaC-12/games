// "How to play" cards: a few short lines plus one tip for each game.
export const RULES = {
  bingo: {
    how: ['Both players fill a 5×5 grid with the numbers 1 to 25, in any order.', 'Take turns calling a number. It gets crossed off on both grids.', 'A full row, column or diagonal is a line. Each line lights up one letter of BINGO.', 'First to 5 lines (B-I-N-G-O) wins.'],
    tip: 'Put the numbers you plan to call early in the centre: the middle square sits on 4 lines.'
  },
  dots: {
    how: ['Take turns drawing one line between two dots next to each other.', 'Draw the 4th side of a box and it is yours. Then you go again.', 'When every box is taken, whoever owns more boxes wins.'],
    tip: "Avoid drawing the 3rd side of a box. That hands it to your opponent."
  },
  four: {
    how: ['Take turns dropping a disc into a column. It falls to the lowest empty spot.', 'Get 4 of your discs in a row: across, up and down, or diagonal.', 'If the board fills up with no line, it is a draw.'],
    tip: 'Discs in the middle column can be part of the most lines.'
  },
  ttt: {
    how: ['Take turns putting your mark (X or O) in an empty square.', 'Get 3 in a row, across, down or diagonal, to win.', 'Full board with no line is a draw.'],
    tip: 'Make two threats at once, so they can only block one.'
  },
  ships: {
    how: ['Place your 5 ships (4, 3, 3, 2 and 2 squares long). Ships never touch.', "Take turns firing at a square in your opponent's waters.", 'You will see a hit, a miss, or "sunk" when a whole ship is hit.', 'Sink all their ships first to win.'],
    tip: 'After a hit, fire at the squares next to it to find which way the ship runs.'
  },
  memory: {
    how: ['All cards start face down. On your turn, flip two.', 'If they match, you keep the pair and go again.', 'If not, they flip back and it is the other player\'s turn.', 'Most pairs at the end wins.'],
    tip: "Watch your opponent's flips too. Their misses show you where cards are."
  },
  rps: {
    how: ['Both players pick Rock, Paper or Scissors in secret.', 'Rock beats Scissors, Scissors beats Paper, Paper beats Rock. Same pick is a tie.', 'First to win 3 rounds wins the game.'],
    tip: 'People often avoid repeating a move that just lost. The computer on Hard learns your habits!'
  },
  hangman: {
    how: ['One player sets a secret word (with an optional hint). The other guesses letters.', 'Right letters appear in the word. Wrong ones add a part to the drawing.', 'Guess the whole word before 6 wrong guesses to win.', 'Players swap roles each new round.'],
    tip: 'Start with common letters like E, A, I, R, T, O and N.'
  },
  othello: {
    how: ['Place a disc so that one or more of their discs are trapped in a straight line between your new disc and another of yours.', 'All trapped discs flip to your colour. Lines can go across, down or diagonal.', 'You must flip at least one disc. If you can\'t, your turn is skipped.', 'When nobody can move, the most discs wins.'],
    tip: 'Corners can never be flipped. Avoid the squares right next to a corner until it is taken.'
  },
  pentago: {
    how: ['The board is 4 small 3×3 boards. Each turn has two steps.', 'Step 1: place your marble in any empty hole.', 'Step 2: twist any one of the 4 small boards a quarter turn, either way.', 'Get 5 in a row (across, down or diagonal) after your twist to win.'],
    tip: 'The twist can break their line as well as finish yours. Always check both.'
  },
  gobblet: {
    how: ['Each player has 6 pieces: 2 small, 2 medium, 2 large.', 'On your turn, place a new piece or move one of yours already on the board.', 'A bigger piece can cover ("gobble") any smaller piece, yours or theirs.', 'Get 3 of your colour showing in a row to win.'],
    tip: 'Careful when moving a piece: you might uncover their piece underneath and hand them a line.'
  },
  mancala: {
    how: ['Your 6 pits are the bottom row. Your store is on the right.', 'Pick one of your pits. Its seeds are dropped one by one anticlockwise, into your store too, but not into theirs.', 'Last seed in your store? Go again. Last seed in an empty pit of yours? Capture it plus the seeds opposite.', "When one side is empty, the game ends. Most seeds in the store wins."],
    tip: 'Count the seeds: a pit with exactly enough to reach your store gives you a free turn.'
  },
  bulls: {
    how: ['Each player picks a secret 4-digit number with no repeated digits.', "Take turns guessing your opponent's number.", 'Bull = right digit in the right place. Cow = right digit in the wrong place.', 'First to get 4 bulls wins. The second player always gets the same number of guesses, so a tie is possible.'],
    tip: 'Use guesses that test new digits early, then shuffle positions once you know which digits are in.'
  },
  codebreak: {
    how: ['Each player hides a code of 4 coloured pegs (6 colours, repeats allowed).', "Take turns guessing your opponent's code.", 'Black pin = right colour in the right spot. White pin = right colour in the wrong spot.', 'Crack it in fewer guesses to win. You get up to 10.'],
    tip: 'Every new guess should fit all the clues you already have.'
  },
  mines: {
    how: ['Each player hides 7 mines in their own 6×6 field.', "Take turns digging one square in your opponent's field.", 'A number shows how many mines touch that square. Hit a mine and you lose a heart.', 'Clear every safe square of their field to win. Lose all 3 hearts and you lose.'],
    tip: 'If a "1" touches only one hidden square, that square is a mine, so dig around it.'
  },
  quoridor: {
    how: ['Race your pawn to the far side of the board.', 'Each turn: move one square, or place a wall (2 squares long). You have 6 walls.', 'If your pawns are face to face, you can jump over theirs.', 'Walls can slow anyone down but can never fully block a path.'],
    tip: "Save walls for when they're close to winning. A late wall costs them more steps."
  },
  flag: {
    how: ['Each army has 12 hidden pieces. You only see your own ranks.', 'Move one piece one square (up, down, left or right). Scouts can move any distance in a straight line.', 'Move onto an enemy to attack. Both ranks are shown: the higher number wins, and equal ranks both go.', 'Special: the Spy beats the Marshal if it attacks first. Bombs beat everything except Miners. Bombs and the Flag never move.', "Capture their Flag, or leave them with no moves, to win."],
    tip: 'Hide your Flag in the back row with Bombs next to it, and use Scouts to find out what their pieces are.'
  }
};
