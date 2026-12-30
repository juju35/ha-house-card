// The elements of the editor, defined as its part comes in
import { HouseCardsEditor } from "./editor-cards.js";
import { HouseRoomsEditor } from "./editor-rooms.js";
import { HouseCardEditor, HouseMiniCardEditor } from "./editor.js";
import { hcDefine } from "./parts.js";

hcDefine("house-cards-editor", HouseCardsEditor);
hcDefine("house-rooms-editor", HouseRoomsEditor);
hcDefine("house-card-editor", HouseCardEditor);
hcDefine("house-mini-card-editor", HouseMiniCardEditor);
