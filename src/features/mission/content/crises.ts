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
  // Ada, who borrows Fight, Hack and Slip.
  clinic: {
    summary: 'Trapped in a clinic by armed men',
    capture: 'The armed men in the clinic reached Ada.',
    lines: {
      fight: [
        "Ada's hands close into fists she never learned to make.",
        'Ren leans in from Osaka, and Ada shoulders a gunman into the medicine shelves.',
      ],
      hack: [
        "Nils taps a rhythm on a desk in Oslo, and Ada's fingers play it on the clinic keypad.",
        "Nils reads the lock from Oslo, and the clinic's back door clicks open for Ada.",
      ],
      slip: [
        "Ada goes as still as Sol, and a guard's torch slides right past her.",
        'Sol ducks in Lima, and Ada slides under the counter as boots go by.',
      ],
    },
  },
  ferry: {
    summary: 'Hunted by armed men on a night ferry',
    capture: 'The armed men on the ferry reached Ada.',
    lines: {
      fight: [
        "Ren sets his feet in Osaka, and Ada throws a man against the ferry's rail.",
        'Ada swings a life ring the way Ren swings a fist, and a torch goes out.',
      ],
      hack: [
        "Nils counts under his breath, and Ada's fingers find the code for the engine room.",
        'Nils presses one key in Oslo, and Ada puts out every light on the ferry.',
      ],
      slip: [
        'Sol listens to the deck boards, and Ada crosses them without a creak.',
        'Ada folds herself behind the lifeboats, as small and quiet as Sol.',
      ],
    },
  },
  lift: {
    summary: 'Trapped in a hospital lift that keeps slipping',
    capture: 'The hospital lift gave way with Ada inside.',
    lines: {
      fight: [
        "Ren braces in Osaka, and Ada forces the lift doors a hand's width apart.",
        "Ada's arms should give out, but Ren's strength holds the doors.",
      ],
      hack: [
        "Nils hums at his desk, and Ada wakes the lift's emergency brake.",
        'Nils names the wires from Oslo, and Ada joins the right two in the dark.',
      ],
      slip: [
        'Sol breathes out, and Ada squeezes through the gap before the lift drops again.',
        'Ada climbs through the hatch as lightly as Sol, and the cable barely stirs.',
      ],
    },
  },
  // Ren, who borrows Slip, Treat and Hack.
  match: {
    summary: 'Ambushed after a match',
    capture: 'The ambush after the match caught Ren.',
    lines: {
      slip: [
        "Sol breathes out in the dark, and Ren slides sideways out of a stranger's grip.",
        'Ren drops low the way Sol would, and two fists meet above his head.',
      ],
      treat: [
        "Ada's thumbs press down through Ren's hands until the bleeding stops.",
        'Ada talks softly in Lagos, and Ren tapes his split knuckles one-handed.',
      ],
      hack: [
        "Nils hums in Oslo, and Ren's bruised thumbs find the code for the back gate.",
        'Nils squints in Oslo, and Ren kills the street lights with three quick taps.',
      ],
    },
  },
  rooftops: {
    summary: 'Chased across rooftops by a drone',
    capture: 'The drone cornered Ren on the rooftops.',
    lines: {
      slip: [
        'Sol walks a crack in the floor in Lima, and Ren crosses a beam between two roofs.',
        'Ren flattens against a water tank, as still as Sol, and the drone drifts past.',
      ],
      treat: [
        "Ada's hands guide Ren's, and a torn sleeve becomes a bandage.",
        "Ada feels for her own pulse in Lagos, and Ren's pounding heart slows.",
      ],
      hack: [
        "Nils whispers a frequency, and Ren's phone turns the drone away.",
        "Nils types in Oslo, and Ren's thumbs send the drone to the wrong roof.",
      ],
    },
  },
  gym: {
    summary: 'Trapped in a burning gym',
    capture: 'The fire in the gym closed in on Ren.',
    lines: {
      slip: [
        'Sol stays low in Lima, and Ren crawls out from under the smoke.',
        'Ren twists between two fallen beams, as loose as Sol.',
      ],
      treat: [
        'Ada breathes low and slow in Lagos, and Ren stops choking on the smoke.',
        "Ada's hands know burns, and Ren wraps his palm without a wince.",
      ],
      hack: [
        "Nils traces a circuit in Oslo, and Ren starts the gym's sprinklers.",
        'Nils remembers how old alarms work, and Ren opens the fire shutters.',
      ],
    },
  },
  // Sol, who borrows Hack, Fight and Treat.
  vault: {
    summary: 'Sealed in a vault with little air',
    capture: 'Sol ran out of air in the vault.',
    lines: {
      hack: [
        "Nils murmurs numbers in Oslo, and Sol's fingers punch them into the vault panel.",
        "Nils closes his eyes in Oslo, and Sol hears the vault's lock give itself away.",
      ],
      fight: [
        "Ren's knuckles ache in Osaka as Sol's fist dents the vault door.",
        'Ren roars in Osaka, and Sol drags the vault wheel round another turn.',
      ],
      treat: [
        "Ada counts slowly in Lagos, and Sol's racing breath falls into time.",
        'Ada says to sip the air, and Sol makes one breath last as long as three.',
      ],
    },
  },
  tunnel: {
    summary: 'Trapped in a tunnel filling with water',
    capture: 'The water in the tunnel rose over Sol.',
    lines: {
      hack: [
        'Nils pictures the pump room from Oslo, and Sol restarts the right pump.',
        "Nils reads a flooded panel through Sol's eyes, and the tunnel lights return.",
      ],
      fight: [
        'Ren plants his feet in Osaka, and Sol wrenches the rusted valve half a turn.',
        'Ren pulls in Osaka, and Sol hauls the grate off the tunnel wall.',
      ],
      treat: [
        "Ada rubs her own hands in Lagos, and the feeling comes back to Sol's.",
        "Ada counts to four, and Sol's shivering slows enough to swim.",
      ],
    },
  },
  train: {
    summary: "On a train that won't stop",
    capture: 'The runaway train hit the buffers with Sol on board.',
    lines: {
      hack: [
        'Nils walks through the menus in Oslo, and Sol slows the train a little.',
        'Nils finds the signal box, and Sol sends the train down an empty track.',
      ],
      fight: [
        "Ren's arms burn in Osaka as Sol drags on the train's handbrake.",
        "Ren kicks in Osaka, and the driver's door gives way for Sol.",
      ],
      treat: [
        'Ada kneels in Lagos, and Sol brings the fainted driver round.',
        "Ada checks for breaks from Lagos, and Sol gets up after the train's last jolt.",
      ],
    },
  },
  // Nils, who borrows Slip, Treat and Fight.
  building: {
    summary: 'His building is locked down around him',
    capture: 'The locked-down building closed in on Nils.',
    lines: {
      slip: [
        'Nils holds his breath the way Sol does and eases past the door before the lock bites.',
        'Sol waits for the gap, and Nils rolls under the shutter as it falls.',
      ],
      treat: [
        'Ada is far off in Lagos, yet Nils feels her guide his shaking hands over the wound.',
        'Ada ties a knot in Lagos, and Nils has a neat bandage round his arm.',
      ],
      fight: [
        "Ren's shoulder drops in Osaka, and Nils hits the jammed door like a battering ram.",
        'Ren breathes out hard, and Nils puts a fire extinguisher through the glass.',
      ],
    },
  },
  cableCar: {
    summary: 'In a cable car on a fraying line',
    capture: 'The line snapped with Nils in the cable car.',
    lines: {
      slip: [
        'Sol goes loose and light, and Nils slides out along the roof before the wind notices.',
        'Nils edges along the cable the way Sol would, and does not look down.',
      ],
      treat: [
        "Ada folds her hands in Lagos, and warmth creeps back into Nils's fingers.",
        "Ada hushes him from Lagos, and Nils's dizzy head clears.",
      ],
      fight: [
        'Ren grips hard in Osaka, and Nils holds the fraying line together.',
        'Ren heaves in Osaka, and Nils forces the frozen hatch.',
      ],
    },
  },
  serverRoom: {
    summary: 'Cornered in a guarded server room',
    capture: 'The guards in the server room caught Nils.',
    lines: {
      slip: [
        'Nils stands between two racks, as still as Sol, and the guard walks on.',
        'Sol steps softly in Lima, and Nils crosses the server room without a sound.',
      ],
      treat: [
        "Ada's voice stays level, and Nils stops the bleeding with a strip of sleeve.",
        "Ada slows her breath in Lagos, and the panic lets go of Nils's chest.",
      ],
      fight: [
        'Ren ducks and swings in Osaka, and Nils puts a guard on the floor.',
        'Ren shoves in Osaka, and Nils topples a server rack across the door.',
      ],
    },
  },
};
