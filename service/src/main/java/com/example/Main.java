package com.example;

import com.example.bean.Card;
import com.example.bean.CardInSpread;
import com.example.bean.Tarot;
import com.example.utils.TarotUtils;

import java.util.ArrayList;
import java.util.List;

public class Main {

    /**
     * 生成prompt并打印
     */
    public static void main(String[] args) {
        withoutSpread("我的一位女性朋友想知道，她的友缘是什么样子的，比如说是阶段式的，还是会有一个能陪伴至天长地久，还是说会一直孤独一直缺少朋友？");
    }

    private static void withSpread(String question) {
        List<CardInSpread> spread = new ArrayList<>();
        spread.add(new CardInSpread(1, new Card(Tarot.WANDS_PAGE, false), "Ta是什么类型"));
        spread.add(new CardInSpread(2, new Card(Tarot.THE_CHARIOT, false), "Ta已经出现了吗"));
        spread.add(new CardInSpread(3, new Card(Tarot.CUPS_TEN, false), "遇到的阻力"));
        spread.add(new CardInSpread(4, new Card(Tarot.CUPS_KING, true), "相处模式"));
        spread.add(new CardInSpread(5, new Card(Tarot.WANDS_QUEEN, true), "怎样才能遇到Ta"));
        spread.add(new CardInSpread(6, new Card(Tarot.THE_FOOL, true), "指引牌"));
        String userPrompt = TarotUtils.createSpreadPrompt(spread, question);
        System.out.println("--- SYSTEM PROMPT ---");
        System.out.println(TarotUtils.SYSTEM_PROMPT);
        System.out.println("--- USER PROMPT ---");
        System.out.println(userPrompt);
    }

    private static void withoutSpread(String question) {

        List<Card> cards = new ArrayList<>();
        cards.add(new Card(Tarot.PENTACLES_NINE, true));
        cards.add(new Card(Tarot.PENTACLES_QUEEN, false));
        cards.add(new Card(Tarot.THE_MAGICIAN, true));
        String userPrompt = TarotUtils.createSimplePrompt(cards, question);
        System.out.println("--- SYSTEM PROMPT ---");
        System.out.println(TarotUtils.SYSTEM_PROMPT);
        System.out.println("--- USER PROMPT ---");
        System.out.println(userPrompt);
    }
}
