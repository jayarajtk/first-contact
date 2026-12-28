import type { CrisisId, Skill } from '../rules/types';

export type CrisisText = {
  /** The situation in a few words. */
  summary: string;
  /** What it did when its strike captured them. */
  capture: string;
  /** Two story sentences for each skill they can borrow here, since a mission may ask twice. */
  lines: Partial<Record<Skill, readonly [string, string]>>;
};

export const CRISES: Record<CrisisId, CrisisText> = {
  // Awa, who borrows Fight, Hack and Slip.
  clinic: {
    summary: 'Trapped in a clinic by armed men',
    capture: 'The armed men in the clinic reached Awa.',
    lines: {
      fight: [
        "Awa's hands close into fists she never learned to make.",
        'Kai leans in from Taipei, and Awa shoulders a gunman into the medicine shelves.',
      ],
      hack: [
        "Emil taps a rhythm on a desk in Bern, and Awa's fingers play it on the clinic keypad.",
        "Emil reads the lock from Bern, and the clinic's back door clicks open for Awa.",
      ],
      slip: [
        "Awa goes as still as Luz, and a guard's torch slides right past her.",
        'Luz ducks in Bogotá, and Awa slides under the counter as boots go by.',
      ],
    },
  },
  ferry: {
    summary: 'Hunted by armed men on a night ferry',
    capture: 'The armed men on the ferry reached Awa.',
    lines: {
      fight: [
        "Kai sets his feet in Taipei, and Awa throws a man against the ferry's rail.",
        'Awa swings a life ring the way Kai swings a fist, and a torch goes out.',
      ],
      hack: [
        "Emil counts under his breath, and Awa's fingers find the code for the engine room.",
        'Emil presses one key in Bern, and Awa puts out every light on the ferry.',
      ],
      slip: [
        'Luz listens to the deck boards, and Awa crosses them without a creak.',
        'Awa folds herself behind the lifeboats, as small and quiet as Luz.',
      ],
    },
  },
  lift: {
    summary: 'Trapped in a hospital lift that keeps slipping',
    capture: 'The hospital lift gave way with Awa inside.',
    lines: {
      fight: [
        "Kai braces in Taipei, and Awa forces the lift doors a hand's width apart.",
        "Awa's arms should give out, but Kai's strength holds the doors.",
      ],
      hack: [
        "Emil hums at his desk, and Awa wakes the lift's emergency brake.",
        'Emil names the wires from Bern, and Awa joins the right two in the dark.',
      ],
      slip: [
        'Luz breathes out, and Awa squeezes through the gap before the lift drops again.',
        'Awa climbs through the hatch as lightly as Luz, and the cable barely stirs.',
      ],
    },
  },
  // Kai, who borrows Slip, Treat and Hack.
  match: {
    summary: 'Ambushed after a match',
    capture: 'The ambush after the match caught Kai.',
    lines: {
      slip: [
        "Luz breathes out in the dark, and Kai slides sideways out of a stranger's grip.",
        'Kai drops low the way Luz would, and two fists meet above his head.',
      ],
      treat: [
        "Awa's thumbs press down through Kai's hands until the bleeding stops.",
        'Awa talks softly in Dakar, and Kai tapes his split knuckles one-handed.',
      ],
      hack: [
        "Emil hums in Bern, and Kai's bruised thumbs find the code for the back gate.",
        'Emil squints in Bern, and Kai kills the street lights with three quick taps.',
      ],
    },
  },
  rooftops: {
    summary: 'Chased across rooftops by a drone',
    capture: 'The drone cornered Kai on the rooftops.',
    lines: {
      slip: [
        'Luz walks a crack in the floor in Bogotá, and Kai crosses a beam between two roofs.',
        'Kai flattens against a water tank, as still as Luz, and the drone drifts past.',
      ],
      treat: [
        "Awa's hands guide Kai's, and a torn sleeve becomes a bandage.",
        "Awa feels for her own pulse in Dakar, and Kai's pounding heart slows.",
      ],
      hack: [
        "Emil whispers a frequency, and Kai's phone turns the drone away.",
        "Emil types in Bern, and Kai's thumbs send the drone to the wrong roof.",
      ],
    },
  },
  gym: {
    summary: 'Trapped in a burning gym',
    capture: 'The fire in the gym closed in on Kai.',
    lines: {
      slip: [
        'Luz stays low in Bogotá, and Kai crawls out from under the smoke.',
        'Kai twists between two fallen beams, as loose as Luz.',
      ],
      treat: [
        'Awa breathes low and slow in Dakar, and Kai stops choking on the smoke.',
        "Awa's hands know burns, and Kai wraps his palm without a wince.",
      ],
      hack: [
        "Emil traces a circuit in Bern, and Kai starts the gym's sprinklers.",
        'Emil remembers how old alarms work, and Kai opens the fire shutters.',
      ],
    },
  },
  // Luz, who borrows Hack, Fight and Treat.
  vault: {
    summary: 'Sealed in a vault with little air',
    capture: 'Luz ran out of air in the vault.',
    lines: {
      hack: [
        "Emil murmurs numbers in Bern, and Luz's fingers punch them into the vault panel.",
        "Emil closes his eyes in Bern, and Luz hears the vault's lock give itself away.",
      ],
      fight: [
        "Kai's knuckles ache in Taipei as Luz's fist dents the vault door.",
        'Kai roars in Taipei, and Luz drags the vault wheel round another turn.',
      ],
      treat: [
        "Awa counts slowly in Dakar, and Luz's racing breath falls into time.",
        'Awa says to sip the air, and Luz makes one breath last as long as three.',
      ],
    },
  },
  tunnel: {
    summary: 'Trapped in a tunnel filling with water',
    capture: 'The water in the tunnel rose over Luz.',
    lines: {
      hack: [
        'Emil pictures the pump room from Bern, and Luz restarts the right pump.',
        "Emil reads a flooded panel through Luz's eyes, and the tunnel lights return.",
      ],
      fight: [
        'Kai plants his feet in Taipei, and Luz wrenches the rusted valve half a turn.',
        'Kai pulls in Taipei, and Luz hauls the grate off the tunnel wall.',
      ],
      treat: [
        "Awa rubs her own hands in Dakar, and the feeling comes back to Luz's.",
        "Awa counts to four, and Luz's shivering slows enough to swim.",
      ],
    },
  },
  train: {
    summary: "On a train that won't stop",
    capture: 'The runaway train hit the buffers with Luz on board.',
    lines: {
      hack: [
        'Emil walks through the menus in Bern, and Luz slows the train a little.',
        'Emil finds the signal box, and Luz sends the train down an empty track.',
      ],
      fight: [
        "Kai's arms burn in Taipei as Luz drags on the train's handbrake.",
        "Kai kicks in Taipei, and the driver's door gives way for Luz.",
      ],
      treat: [
        'Awa kneels in Dakar, and Luz brings the fainted driver round.',
        "Awa checks for breaks from Dakar, and Luz gets up after the train's last jolt.",
      ],
    },
  },
  // Emil, who borrows Slip, Treat and Fight.
  building: {
    summary: 'His building is locked down around him',
    capture: 'The locked-down building closed in on Emil.',
    lines: {
      slip: [
        'Emil holds his breath the way Luz does and eases past the door before the lock bites.',
        'Luz waits for the gap, and Emil rolls under the shutter as it falls.',
      ],
      treat: [
        'Awa is far off in Dakar, yet Emil feels her guide his shaking hands over the wound.',
        'Awa ties a knot in Dakar, and Emil has a neat bandage round his arm.',
      ],
      fight: [
        "Kai's shoulder drops in Taipei, and Emil hits the jammed door like a battering ram.",
        'Kai breathes out hard, and Emil puts a fire extinguisher through the glass.',
      ],
    },
  },
  cableCar: {
    summary: 'In a cable car on a fraying line',
    capture: 'The line snapped with Emil in the cable car.',
    lines: {
      slip: [
        'Luz goes loose and light, and Emil slides out along the roof before the wind notices.',
        'Emil edges along the cable the way Luz would, and does not look down.',
      ],
      treat: [
        "Awa folds her hands in Dakar, and warmth creeps back into Emil's fingers.",
        "Awa hushes him from Dakar, and Emil's dizzy head clears.",
      ],
      fight: [
        'Kai grips hard in Taipei, and Emil holds the fraying line together.',
        'Kai heaves in Taipei, and Emil forces the frozen hatch.',
      ],
    },
  },
  serverRoom: {
    summary: 'Cornered in a guarded server room',
    capture: 'The guards in the server room caught Emil.',
    lines: {
      slip: [
        'Emil stands between two racks, as still as Luz, and the guard walks on.',
        'Luz steps softly in Bogotá, and Emil crosses the server room without a sound.',
      ],
      treat: [
        "Awa's voice stays level, and Emil stops the bleeding with a strip of sleeve.",
        "Awa slows her breath in Dakar, and the panic lets go of Emil's chest.",
      ],
      fight: [
        'Kai ducks and swings in Taipei, and Emil puts a guard on the floor.',
        'Kai shoves in Taipei, and Emil topples a server rack across the door.',
      ],
    },
  },
};
