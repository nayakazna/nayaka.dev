%% kolomnotes.cls
%% lecture + personal notes, on tufte-latex, in the kolom look.
%%
%%   \documentclass{kolomnotes}                        % tufte-handout style
%%   \documentclass[book, palette=soga]{kolomnotes}    % tufte-book style
%%
%% tufte stays tufte: wide outer margin, sidenotes and margin notes, margin
%% figures, fullwidth, \newthought, rules instead of boxes. kolom adds the
%% dyes, papers, type, ornaments, theorem look and the ruler footer.
%%
%% options
%%   book | (default handout)       base class
%%   palette = lasem | soga | nila | pandan | mangsi
%%   paper   = mori | kapas | sogan
%%   dark                           light ink on a dark indigo ground
%%   ornament = full | light | none  full = tumpal/kawung border in the head
%%   ruler = true | false           the log scale page cursor in the footer
%%   physics                        loads the physics package
%%   contentsword = <text>          title of the table of contents
%%   anything else goes straight to tufte (a4paper, justified, twoside ...)
%% xelatex recommended. needs kolom-palette, kolom-notes-math, kolom-ornaments.
\NeedsTeXFormat{LaTeX2e}
\ProvidesClass{kolomnotes}[2026/11/22 kolom notes, on tufte-latex]
\RequirePackage{iftex}
\ifPDFTeX
  \ClassError{kolomnotes}{Kolom needs XeLaTeX or LuaLaTeX}%
    {Compile with xelatex.}
\fi
\RequirePackage{pgfopts}
\RequirePackage{etoolbox}

\newif\ifkolom@book
\newif\ifkolom@ruler \kolom@rulertrue
\def\kolom@ornament{light}
\def\kolom@palopts{palette=lasem}
\def\kolom@mathopts{}
\def\kolom@passopts{nofonts}
\def\kolom@contentsword{Contents}
\pgfkeys{/kolomn/.cd,
  book/.is if=kolom@book, book/.default=true,
  ruler/.is if=kolom@ruler, ruler/.default=true,
  ornament/.store in=\kolom@ornament,
  physics/.code={\def\kolom@mathopts{physics}},
  palette/.code={\edef\kolom@palopts{\kolom@palopts,palette=#1}},
  paper/.code={\edef\kolom@palopts{\kolom@palopts,paper=#1}},
  dark/.code={\edef\kolom@palopts{\kolom@palopts,dark}},
  contentsword/.store in=\kolom@contentsword,
  .unknown/.code={\edef\kolom@passopts{\kolom@passopts,\pgfkeyscurrentname}},
}
\ProcessPgfOptions{/kolomn}

% xunicode and unicode-math don't get along, and we don't want tufte's fonts
\expandafter\def\csname ver@xltxtra.sty\endcsname{2099/01/01}
\expandafter\def\csname ver@xunicode.sty\endcsname{2099/01/01}
\ifkolom@book
  \expandafter\LoadClass\expandafter[\kolom@passopts]{tufte-book}
\else
  \expandafter\LoadClass\expandafter[\kolom@passopts]{tufte-handout}
\fi

\RequirePackage[\kolom@palopts]{kolom-palette}
\RequirePackage{kolom-ornaments}
\RequirePackage[\kolom@mathopts]{kolom-notes-math}

\AtBeginDocument{\kolompagecolor}
\AtBeginDocument{%
  \@ifpackageloaded{hyperref}{%
    \hypersetup{colorlinks=true, linkcolor=kolomaccent,
      citecolor=kolomaccent, urlcolor=kolomaccent}}{}}

% ---- margin notes and sidenotes: muted, a touch smaller ----
\setsidenotefont{\normalfont\small\color{kolommuted}}
\setmarginnotefont{\normalfont\small\color{kolommuted}}
\setcaptionfont{\normalfont\small\color{kolommuted}}
\setcitationfont{\normalfont\small\color{kolommuted}}
% beamer's \aside works here too
\newcommand\aside[1]{\marginnote{#1}}

\renewcommand\newthought[1]{\tuftebreak\noindent{\scshape\addfontfeatures{LetterSpace=3}#1}}

% ---- headings ----
% tufte doesn't number sections; notes want it
\setcounter{secnumdepth}{2}
\titleformat{\section}[hang]
  {\normalfont\fontsize{17}{20}\selectfont}
  {{\color{kolomaccent}\addfontfeatures{Numbers=Lining}\thesection}}{0.9em}{}
\titleformat{\subsection}[hang]
  {\normalfont\large\itshape}
  {{\color{kolommuted}\upshape\addfontfeatures{Numbers=Lining}\thesubsection}}{0.9em}{}
\titleformat{\paragraph}[runin]
  {\normalfont\itshape\color{kolomaccent}}{\theparagraph}{1em}{}
\titlespacing*{\section}{0pt}{3.8ex plus 1ex minus .2ex}{2.2ex plus .2ex}

\renewcommand\sectionmark[1]{\markright{#1}}

% chapter opener (book): big numeral, big title, hairline, one ornament at the corner
\newcommand\kolomchapterornament[1]{\gdef\kolom@chaporn{#1}}
\let\kolom@chaporn\@empty
\def\kolom@chaporn@default{%
  \ifcase\value{chapter}euclid\or kawung\or phyllotaxis\or parang\or golden\or
    cardioid\or truntum\or truchet\or ford\or spirograph\or sierpinski\or koch\else
    kawung\fi}
\newcommand\kolom@chapafter{%
  \par\vspace{0.6em}{\color{kolomrule}\hrule height0.4pt}\end{fullwidth}%
  \ifx\kolom@chaporn\@empty\edef\kolom@thisorn{\kolom@chaporn@default}%
  \else\let\kolom@thisorn\kolom@chaporn\global\let\kolom@chaporn\@empty\fi
  \ifnum\value{chapter}>0
    \begin{tikzpicture}[remember picture,overlay]
      \pic[scale=1.15] at ([xshift=-2.2cm,yshift=-2.6cm]current page.north east)
        {kolom/\kolom@thisorn};
    \end{tikzpicture}%
  \fi}
\newcommand\kolom@chaplabel{%
  {\color{kolomaccent}\fontsize{30}{33}\selectfont
   \addfontfeatures{Numbers=Lining}\thechapter}}
\ifkolom@book
  \titleformat{\chapter}[display]
    {\relax\begin{fullwidth}}
    {\kolom@chaplabel}
    {0.4em}
    {\fontsize{30}{33}\selectfont\rmfamily}
    [\kolom@chapafter]
  \titlespacing*{\chapter}{0pt}{30pt}{30pt}
\fi

% ---- the tumpal/kawung border: 27 cells (3^3), triangle, kawung, triangle ...
% \kolom@border{x0}{width}{y}{dir}  dir = -1 hangs below y, +1 stands on it
\newcommand\kolom@border[4]{%
  \pgfmathsetlengthmacro\kolom@sw{(#2)/27}%
  \foreach \t in {0,...,26}{%
    \pgfmathsetlengthmacro\kolom@cx{(#1)+(\t+0.5)*(#2)/27}%
    \ifodd\t
      \pic[scale=0.12] at (\kolom@cx,{(#3)+(#4)*1.25mm}) {kolom/kawungfill};%
    \else
      \fill[kolom@tum] (\kolom@cx-0.4*\kolom@sw,#3)
        -- (\kolom@cx+0.4*\kolom@sw,#3)
        -- (\kolom@cx,{(#3)+(#4)*2.4mm}) -- cycle;%
    \fi}}

% ---- running head: section left, title right, a hairline, a rosette at the join
\newcommand\kolom@head{%
  \begin{tikzpicture}[baseline=0pt]
    \useasboundingbox (0,-0.5mm) rectangle (\headwidth,3.5mm);
    \node[anchor=base west, inner sep=0, text=kolomink] at (0,0)
      {\kolomkicker{\rightmark}};
    \node[anchor=base east, inner sep=0, text=kolommuted] at (\headwidth,0)
      {\kolomkicker{\plaintitle}};
    \draw[kolomink, line width=0.8pt] (0,-1.6mm) -- (\textwidth,-1.6mm);
    \draw[kolomrule, line width=0.4pt] (\textwidth+\marginparsep,-1.6mm) -- (\headwidth,-1.6mm);
    \def\kolom@tmp{none}\ifx\kolom@ornament\kolom@tmp\else
      \pic[scale=0.17, kolom/rosette line=0.35pt] at
        (\textwidth+0.5\marginparsep,-1.6mm) {kolom/rosette};
      \def\kolom@tmp{full}\ifx\kolom@ornament\kolom@tmp
        \kolom@border{\textwidth+\marginparsep}{\headwidth-\textwidth-\marginparsep}{-3.7mm}{-1}
      \fi
    \fi
  \end{tikzpicture}}

% ---- footer: slide rule C scale (ticks at log10 x, x = 1..10), cursor = how
% far through the document you are, snapped to the nearest half unit tick.
% the last page number comes from the aux file, so it needs two runs.
\def\kolom@lastpage{2}
\AtEndDocument{\immediate\write\@auxout{\string\gdef\string\kolom@lastpage{\thepage}}}
\newcommand\kolom@footer{%
  \begin{tikzpicture}[baseline=0pt]
    \useasboundingbox (0,0) rectangle (\headwidth,0);
    \ifkolom@ruler
      \pgfmathsetlengthmacro\kolom@rw{\headwidth-\textwidth-\marginparsep}
      \pgfmathsetlengthmacro\kolom@rx{\textwidth+\marginparsep}
      \begin{scope}[shift={(\kolom@rx,0)}]
        \draw[kolomrule, line width=0.4pt] (0,0) -- (\kolom@rw,0);
        \foreach \n in {1,...,10}
          \draw[kolommuted, line width=0.4pt] ({ln(\n)/ln(10)*\kolom@rw},0) -- ++(0,1.5mm);
        \foreach \n in {11,...,19}
          \draw[kolomrule, line width=0.3pt] ({ln(\n/10)/ln(10)*\kolom@rw},0) -- ++(0,0.7mm);
        \foreach \n in {15,25,35,45,55,65,75,85,95}
          \draw[kolomrule, line width=0.3pt] ({ln(\n/10)/ln(10)*\kolom@rw},0) -- ++(0,1mm);
        \pgfmathsetmacro\kolom@prog{min(1,max(0,(\value{page}-1)/max(1,\kolom@lastpage-1)))}
        \pgfmathsetmacro\kolom@logprog{ln(round(2*(1+9*\kolom@prog))/2)/ln(10)*\kolom@rw}
        \draw[kolomaccent, line width=0.7pt] (\kolom@logprog pt,0) -- ++(0,1.5mm);
        \fill[kolomaccent] (\kolom@logprog pt,-0.2mm) -- ++(-0.9mm,-1.3mm) -- ++(1.8mm,0) -- cycle;
      \end{scope}
    \fi
    \node[anchor=base east, inner sep=0] at (\headwidth,-5mm)
      {{\fontsize{9}{11}\selectfont {\color{kolomink}\thepage}\,{\color{kolommuted}/\,\kolom@lastpage}}};
  \end{tikzpicture}}

\fancyhf{}
\fancyhead[L]{\kolom@head}
\fancyfoot[L]{\kolom@footer}
\renewcommand\headrulewidth{0pt}
\renewcommand\footrulewidth{0pt}
\fancypagestyle{plain}{\fancyhf{}\fancyfoot[L]{\kolom@footer}%
  \renewcommand\headrulewidth{0pt}\renewcommand\footrulewidth{0pt}}
\fancypagestyle{empty}{\fancyhf{}}
\setlength\footskip{12mm}

% ---- title ----
\newcommand\subtitle[1]{\gdef\@subtitle{#1}}
\let\@subtitle\@empty
\renewcommand\maketitle{%
  \newpage
  \global\@topnum\z@
  \begin{fullwidth}%
    \setlength\parindent{0pt}\setlength\parskip{0pt}%
    \ifkolom@book\vspace*{5\baselineskip}\fi
    {\color{kolomink}\fontsize{30}{33}\selectfont\@title\par}%
    \ifx\@subtitle\@empty\else
      \vspace{0.5em}{\color{kolommuted}\fontsize{15}{18}\selectfont\itshape\@subtitle\par}\fi
    \vspace{0.9em}%
    {\color{kolomink}\large\scshape\@author\par}%
    \vspace{0.2em}{\color{kolommuted}\itshape\@date\par}\vspace{0.9em}%
    \begin{tikzpicture}[baseline=0pt]
      \useasboundingbox (0,-1.2mm) rectangle (\textwidth+\marginparsep+\marginparwidth,3.6mm);
      \draw[kolomink, line width=0.8pt] (0,0) -- (\textwidth,0);
      \draw[kolomrule, line width=0.4pt] (\textwidth,0)
        -- (\textwidth+\marginparsep+\marginparwidth,0);
      \def\kolom@tmp{none}\ifx\kolom@ornament\kolom@tmp\else
        \kolom@border{0pt}{\textwidth+\marginparsep+\marginparwidth}{-1.4mm}{-1}
      \fi
    \end{tikzpicture}%
  \end{fullwidth}%
  \thispagestyle{plain}%
  \tuftebreak
  \@afterindentfalse\@afterheading}

% ---- table of contents ----
\renewcommand\contentsname{\kolom@contentsword}
\titlecontents{chapter}[2.4em]
  {\vspace{1.2\baselineskip}\fontsize{15}{18}\selectfont}
  {{\color{kolomaccent}\addfontfeatures{Numbers=Lining}\contentslabel{2.4em}}}
  {\hspace*{0em}}
  {{\color{kolomrule}\titlerule*[0.5em]{.}}\ {\thecontentspage}}
\titlecontents{section}[2.4em]
  {\vspace{0.15\baselineskip}\fontsize{12}{15}\selectfont}
  {{\color{kolomaccent}\addfontfeatures{Numbers=Lining}\contentslabel{2.4em}}}
  {\hspace*{0em}}
  {{\color{kolomrule}\titlerule*[0.5em]{.}}\ {\thecontentspage}}
\titlecontents{subsection}[4.8em]
  {\fontsize{10.5}{13}\selectfont\itshape\color{kolommuted}}
  {\contentslabel{2.4em}}
  {}
  {{\color{kolomrule}\titlerule*[0.5em]{.}}\ {\thecontentspage}}

\endinput
