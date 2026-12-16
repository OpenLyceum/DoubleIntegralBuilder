import {
  BasicActionsKeyboardHelpSection,
  ComboBoxKeyboardHelpSection,
  KeyboardHelpIconFactory,
  KeyboardHelpSection,
  KeyboardHelpSectionRow,
  MoveDraggableItemsKeyboardHelpSection,
  SliderControlsKeyboardHelpSection,
  TwoColumnKeyboardHelpContent,
} from "scenerystack/scenery-phet";
import { StringManager } from "../../i18n/StringManager.js";

export class PolarKeyboardHelpContent extends TwoColumnKeyboardHelpContent {
  public constructor() {
    const { controls } = StringManager.getInstance().getPolarA11yStrings();
    super(
      [new BasicActionsKeyboardHelpSection(), new ComboBoxKeyboardHelpSection()],
      [
        new KeyboardHelpSection(controls.cellPickerStringProperty, [
          KeyboardHelpSectionRow.labelWithIcon(
            controls.cellPickerStringProperty,
            KeyboardHelpIconFactory.arrowKeysRowIcon(),
            { labelInnerContent: controls.cellPickerHelpStringProperty },
          ),
        ]),
        new MoveDraggableItemsKeyboardHelpSection(),
        new SliderControlsKeyboardHelpSection(),
      ],
    );
  }
}
