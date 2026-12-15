import React from 'react';
import {Composition} from 'remotion';
import {Scoreboard, scoreboardDefaults} from './Scoreboard';
import {GoalMeter, meterDefaults} from './GoalMeter';
import {Card, cardDefaults} from './Card';
import {HookTitle, hookDefaults} from './HookTitle';
import {Timeline, timelineDefaults} from './Timeline';
import {MathFloat, mathDefaults} from './MathFloat';
import {MathReveal, mathRevealDefaults} from './MathReveal';
import {Milestone, milestoneDefaults} from './Milestone';
import {DealTracker, trackerDefaults} from './DealTracker';
import {AdGrid, gridDefaults, AskBar, askDefaults, AdCta, ctaDefaults} from './AdGrid';
import {RoadBar, roadDefaults} from './RoadBar';

// Every composition is 1080x1920 @30 with a transparent background. render.py renders them as PNG sequences
// (props passed per reel from edit.json "remotion" entries) and overlays them at their start time.
const dur = ({props}: {props: any}) => ({durationInFrames: Math.max(1, Math.round((props.dur ?? 10) * 30))});

export const Root: React.FC = () => (
  <>
    <Composition id="Scoreboard" component={Scoreboard as any} width={1080} height={1920} fps={30}
                 durationInFrames={300} defaultProps={scoreboardDefaults} calculateMetadata={dur} />
    <Composition id="GoalMeter" component={GoalMeter as any} width={1080} height={1920} fps={30}
                 durationInFrames={300} defaultProps={meterDefaults} calculateMetadata={dur} />
    <Composition id="HookTitle" component={HookTitle as any} width={1080} height={1920} fps={30}
                 durationInFrames={60} defaultProps={hookDefaults} calculateMetadata={dur} />
    <Composition id="Card" component={Card as any} width={1080} height={1920} fps={30}
                 durationInFrames={90} defaultProps={cardDefaults} calculateMetadata={dur} />
    <Composition id="Timeline" component={Timeline as any} width={1080} height={1920} fps={30}
                 durationInFrames={180} defaultProps={timelineDefaults} calculateMetadata={dur} />
    <Composition id="MathFloat" component={MathFloat as any} width={1080} height={1920} fps={30}
                 durationInFrames={90} defaultProps={mathDefaults} calculateMetadata={dur} />
    <Composition id="MathReveal" component={MathReveal as any} width={1080} height={1920} fps={30}
                 durationInFrames={204} defaultProps={mathRevealDefaults} calculateMetadata={dur} />
    <Composition id="Milestone" component={Milestone as any} width={1080} height={1920} fps={30}
                 durationInFrames={300} defaultProps={milestoneDefaults} calculateMetadata={dur} />
    <Composition id="DealTracker" component={DealTracker as any} width={1080} height={1920} fps={30}
                 durationInFrames={300} defaultProps={trackerDefaults} calculateMetadata={dur} />
    <Composition id="RoadBar" component={RoadBar as any} width={1080} height={1920} fps={30}
                 durationInFrames={300} defaultProps={roadDefaults} calculateMetadata={dur} />
    <Composition id="AdGrid" component={AdGrid as any} width={1080} height={1920} fps={30}
                 durationInFrames={150} defaultProps={gridDefaults} calculateMetadata={dur} />
    <Composition id="AskBar" component={AskBar as any} width={1080} height={1920} fps={30}
                 durationInFrames={150} defaultProps={askDefaults} calculateMetadata={dur} />
    <Composition id="AdCta" component={AdCta as any} width={1080} height={1920} fps={30}
                 durationInFrames={150} defaultProps={ctaDefaults} calculateMetadata={dur} />
  </>
);
