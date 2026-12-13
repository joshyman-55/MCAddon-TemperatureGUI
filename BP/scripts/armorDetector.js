import { EquipmentSlot } from "@minecraft/server";

export function getArmorTempModifier(player) {

    try {
        const container = player.getComponent("minecraft:equippable");
        if (!container) {
            return { coldBonus: 0, heatBonus: 0 };
        }
        const slots = [
            EquipmentSlot.Head,
            EquipmentSlot.Chest,
            EquipmentSlot.Legs,
            EquipmentSlot.Feet,
        ];
        let coldBonus = 0;
        let heatBonus = 0;

        for (const slot of slots) {
            const item = container.getEquipment(slot);
            if (!item) {
                continue;
            }
            const id = item.typeId;
            if (id.includes("diamond")) {
                coldBonus += 8;
                heatBonus += 6;
            }
            else if (id.includes("netherite")) {
                coldBonus += 0;
                heatBonus += 6;
            }
            else if (id.includes("iron")) {
                coldBonus += 4;
                heatBonus += 0;
            }
        }

        return { coldBonus, heatBonus };

    } catch {
        return { coldBonus: 0, heatBonus: 0 };
    }
}